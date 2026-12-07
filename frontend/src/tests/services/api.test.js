import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from "vitest";

import {
    getAuthBoundary,
    advanceAuthBoundary
} from "../../utils/authSessionCoordinator.js";

import {
    withAuthLock
} from "../../utils/authSynchronization.js";



// Mock Axios clients
const mocks = vi.hoisted(() => {

    const clientConfigurations = [];

    const api = vi.fn();

    api.interceptors = {

        request: {
            use: vi.fn()
        },

        response: {
            use: vi.fn()
        }

    };

    const sessionApi = {

        get: vi.fn(),

        post: vi.fn()

    };

    return {
        api,
        sessionApi,
        clientConfigurations
    };
});

vi.mock("axios", () => ({

    default: {

        create: vi.fn()

            .mockImplementationOnce(configuration => {

                mocks.clientConfigurations.push(
                    configuration
                );

                return mocks.api;
            })

            .mockImplementationOnce(configuration => {

                mocks.clientConfigurations.push(
                    configuration
                );

                return mocks.sessionApi;
            })

    }

}));

// Mock browser authentication locking while preserving
// the actual authentication boundary implementation
vi.mock(
    "../../utils/authSynchronization.js",
    async importOriginal => {

        const original = await importOriginal();

        return {

            ...original,

            withAuthLock: vi.fn(
                async operation => operation()
            )

        };
    }
);


import {
    refreshAccessToken,
    endSessionRequest,
    subscribeToSessionExpired
} from "../../services/api.js";


// Retrieve the registered Axios interceptors
const requestHandler =
    mocks.api.interceptors.request.use
        .mock.calls[0][0];

const responseErrorHandler =
    mocks.api.interceptors.response.use
        .mock.calls[0][1];


// Create a simulated Axios authentication error
function createError({
    method = "get",
    url = "/auth/me",
    status = 401,
    retry = false
} = {}) {

    return {

        response: {
            status
        },

        config: requestHandler({

            method,

            url,

            _retry: retry,

            _authBoundary: getAuthBoundary()

        })

    };
}


// Configure a new test environment before every test
beforeEach(() => {

    localStorage.clear();

    advanceAuthBoundary();

    mocks.api.mockReset();

    mocks.sessionApi.get.mockReset();

    mocks.sessionApi.post.mockReset();

    withAuthLock.mockReset();

    withAuthLock.mockImplementation(
        async operation => operation()
    );

    // By default, assume the access token is expired.
    mocks.sessionApi.get.mockRejectedValue({

        response: {
            status: 401
        }

    });

    // By default, refresh succeeds.
    mocks.sessionApi.post.mockResolvedValue({

        data: {

            data: {

                session: {
                    id: "test-session"
                }

            }

        }

    });
});


// Existing Axios session renewal tests
describe("Axios Session Renewal", () => {

    it("shares one refresh across simultaneous requests", async () => {

        await Promise.all([

            refreshAccessToken(),

            refreshAccessToken(),

            refreshAccessToken()

        ]);

        expect(withAuthLock)
            .toHaveBeenCalledTimes(1);

        expect(mocks.sessionApi.get)
            .toHaveBeenCalledTimes(1);

        expect(mocks.sessionApi.get)
            .toHaveBeenCalledWith("/auth/me");

        expect(mocks.sessionApi.post)
            .toHaveBeenCalledTimes(1);

        expect(mocks.sessionApi.post)
            .toHaveBeenCalledWith("/auth/refresh");
    });


    it("retries protected requests after refresh", async () => {

        mocks.api.mockResolvedValue({

            data: "success"

        });

        const result = await responseErrorHandler(
            createError()
        );

        expect(mocks.sessionApi.get)
            .toHaveBeenCalledWith("/auth/me");

        expect(mocks.sessionApi.post)
            .toHaveBeenCalledWith("/auth/refresh");

        expect(mocks.api)
            .toHaveBeenCalledTimes(1);

        expect(result.data)
            .toBe("success");
    });


    it("does not retry a request twice", async () => {

        const error = createError({
            retry: true
        });

        await expect(

            responseErrorHandler(error)

        ).rejects.toBe(error);

        expect(mocks.sessionApi.get)
            .not.toHaveBeenCalled();

        expect(mocks.sessionApi.post)
            .not.toHaveBeenCalled();

        expect(mocks.api)
            .not.toHaveBeenCalled();
    });


    it("does not refresh after failed login", async () => {

        const error = createError({

            method: "post",

            url: "/auth/login"

        });

        await expect(

            responseErrorHandler(error)

        ).rejects.toBe(error);

        expect(mocks.sessionApi.get)
            .not.toHaveBeenCalled();

        expect(mocks.sessionApi.post)
            .not.toHaveBeenCalled();
    });


    it("does not refresh forbidden requests", async () => {

        const error = createError({
            status: 403
        });

        await expect(

            responseErrorHandler(error)

        ).rejects.toBe(error);

        expect(mocks.sessionApi.get)
            .not.toHaveBeenCalled();

        expect(mocks.sessionApi.post)
            .not.toHaveBeenCalled();
    });


    it("notifies listeners when refresh is rejected", async () => {

        const listener = vi.fn();

        const unsubscribe =
            subscribeToSessionExpired(listener);

        const error = {

            response: {
                status: 401
            }

        };

        mocks.sessionApi.post.mockRejectedValue(
            error
        );

        try {

            await expect(

                refreshAccessToken()

            ).rejects.toBe(error);

            expect(mocks.sessionApi.get)
                .toHaveBeenCalledWith("/auth/me");

            expect(mocks.sessionApi.post)
                .toHaveBeenCalledWith("/auth/refresh");

            expect(listener)
                .toHaveBeenCalledTimes(1);

        } finally {

            unsubscribe();
        }
    });


    it("does not treat network failures as session rejection", async () => {

        const listener = vi.fn();

        const unsubscribe =
            subscribeToSessionExpired(listener);

        const error = {

            code: "ERR_NETWORK"

        };

        mocks.sessionApi.post.mockRejectedValue(
            error
        );

        try {

            await expect(

                refreshAccessToken()

            ).rejects.toBe(error);

            expect(mocks.sessionApi.post)
                .toHaveBeenCalledWith("/auth/refresh");

            expect(listener)
                .not.toHaveBeenCalled();

        } finally {

            unsubscribe();
        }
    });


    it("sends logout requests without refreshing", async () => {

        await endSessionRequest();

        expect(withAuthLock)
            .toHaveBeenCalledTimes(1);

        expect(mocks.sessionApi.get)
            .not.toHaveBeenCalled();

        expect(mocks.sessionApi.post)
            .toHaveBeenCalledTimes(1);

        expect(mocks.sessionApi.post)
            .toHaveBeenCalledWith("/auth/logout");
    });

});


// New cross-tab authentication tests
describe("Cross-Tab Authentication Protection", () => {

    it("skips rotation when another tab has restored authentication", async () => {

        const mockUser = {

            id: "test-user",

            email: "customer@example.com"

        };

        mocks.sessionApi.get.mockResolvedValue({

            data: {

                data: {
                    user: mockUser
                }

            }

        });

        const result = await refreshAccessToken();

        expect(mocks.sessionApi.get)
            .toHaveBeenCalledWith("/auth/me");

        expect(mocks.sessionApi.post)
            .not.toHaveBeenCalled();

        expect(result.user)
            .toEqual(mockUser);
    });


    it("retries protected requests without unnecessary rotation", async () => {

        mocks.sessionApi.get.mockResolvedValue({

            data: {

                data: {

                    user: {
                        id: "test-user"
                    }

                }

            }

        });

        mocks.api.mockResolvedValue({

            data: "success"

        });

        const result = await responseErrorHandler(
            createError()
        );

        expect(mocks.sessionApi.get)
            .toHaveBeenCalledTimes(1);

        expect(mocks.sessionApi.post)
            .not.toHaveBeenCalled();

        expect(mocks.api)
            .toHaveBeenCalledTimes(1);

        expect(result.data)
            .toBe("success");
    });


    it("does not refresh after a session verification server error", async () => {

        const error = {

            response: {
                status: 500
            }

        };

        mocks.sessionApi.get.mockRejectedValue(
            error
        );

        await expect(

            refreshAccessToken()

        ).rejects.toBe(error);

        expect(mocks.sessionApi.post)
            .not.toHaveBeenCalled();
    });


    it("does not refresh after a session verification network error", async () => {

        const listener = vi.fn();

        const unsubscribe =
            subscribeToSessionExpired(listener);

        const error = {

            code: "ERR_NETWORK"

        };

        mocks.sessionApi.get.mockRejectedValue(
            error
        );

        try {

            await expect(

                refreshAccessToken()

            ).rejects.toBe(error);

            expect(mocks.sessionApi.post)
                .not.toHaveBeenCalled();

            expect(listener)
                .not.toHaveBeenCalled();

        } finally {

            unsubscribe();
        }
    });


    it("rejects requests from outdated authentication boundaries", async () => {

        const error = createError();

        // Simulate another tab establishing a new session.
        advanceAuthBoundary();

        await expect(

            responseErrorHandler(error)

        ).rejects.toMatchObject({

            code: "AUTH_BOUNDARY_CHANGED"

        });

        expect(mocks.sessionApi.get)
            .not.toHaveBeenCalled();

        expect(mocks.sessionApi.post)
            .not.toHaveBeenCalled();

        expect(mocks.api)
            .not.toHaveBeenCalled();
    });


    it("rejects outdated refresh operations", async () => {

        const previousBoundary =
            getAuthBoundary();

        advanceAuthBoundary();

        await expect(

            refreshAccessToken(previousBoundary)

        ).rejects.toMatchObject({

            code: "AUTH_BOUNDARY_CHANGED"

        });

        expect(mocks.sessionApi.get)
            .not.toHaveBeenCalled();

        expect(mocks.sessionApi.post)
            .not.toHaveBeenCalled();
    });


    it("detects authentication changes during session verification", async () => {

        mocks.sessionApi.get.mockImplementation(
            async () => {

                advanceAuthBoundary();

                throw {

                    response: {
                        status: 401
                    }

                };
            }
        );

        await expect(

            refreshAccessToken()

        ).rejects.toMatchObject({

            code: "AUTH_BOUNDARY_CHANGED"

        });

        expect(mocks.sessionApi.post)
            .not.toHaveBeenCalled();
    });


    it("does not automatically retry protected mutations", async () => {

        for (const method of [
            "post",
            "patch",
            "delete"
        ]) {

            const error = createError({

                method,

                url: "/users/profile"

            });

            await expect(

                responseErrorHandler(error)

            ).rejects.toBe(error);
        }

        expect(mocks.sessionApi.get)
            .not.toHaveBeenCalled();

        expect(mocks.sessionApi.post)
            .not.toHaveBeenCalled();

        expect(mocks.api)
            .not.toHaveBeenCalled();
    });


    it("does not renew authentication for unsupported endpoints", async () => {

        const error = createError({

            method: "get",

            url: "/products"

        });

        await expect(

            responseErrorHandler(error)

        ).rejects.toBe(error);

        expect(mocks.sessionApi.get)
            .not.toHaveBeenCalled();

        expect(mocks.sessionApi.post)
            .not.toHaveBeenCalled();
    });


    it("advances the authentication boundary after logout", async () => {

        const previousBoundary =
            getAuthBoundary();

        await endSessionRequest();

        expect(getAuthBoundary())
            .not.toBe(previousBoundary);

        expect(mocks.sessionApi.post)
            .toHaveBeenCalledWith("/auth/logout");
    });


    it("coordinates logout with an ongoing refresh", async () => {

        let releaseRefresh;

        let markRefreshStarted;

        const refreshGate = new Promise(resolve => {

            releaseRefresh = resolve;

        });

        const refreshStarted = new Promise(resolve => {

            markRefreshStarted = resolve;

        });

        mocks.sessionApi.post.mockImplementation(
            async path => {

                if (path === "/auth/refresh") {

                    markRefreshStarted();

                    await refreshGate;

                    return {

                        data: {

                            data: {

                                session: {
                                    id: "test-session"
                                }

                            }

                        }

                    };
                }

                return {

                    data: {
                        success: true
                    }

                };
            }
        );

        const refresh = refreshAccessToken();

        await refreshStarted;

        const logout = endSessionRequest();

        // Logout must wait for the ongoing refresh.
        expect(mocks.sessionApi.post)
            .toHaveBeenCalledTimes(1);

        releaseRefresh();

        await Promise.all([
            refresh,
            logout
        ]);

        expect(mocks.sessionApi.post)
            .toHaveBeenCalledTimes(2);

        expect(mocks.sessionApi.post)
            .toHaveBeenNthCalledWith(
                1,
                "/auth/refresh"
            );

        expect(mocks.sessionApi.post)
            .toHaveBeenNthCalledWith(
                2,
                "/auth/logout"
            );
    });


    it("rejects unsafe refresh when Web Locks is unavailable", async () => {

        const listener = vi.fn();

        const unsubscribe =
            subscribeToSessionExpired(listener);

        const error = new Error(
            "Browser authentication synchronization is unavailable."
        );

        error.code = "AUTH_LOCK_UNAVAILABLE";

        withAuthLock.mockRejectedValueOnce(error);

        try {

            await expect(

                refreshAccessToken()

            ).rejects.toBe(error);

            expect(mocks.sessionApi.get)
                .not.toHaveBeenCalled();

            expect(mocks.sessionApi.post)
                .not.toHaveBeenCalled();

            expect(listener)
                .toHaveBeenCalledTimes(1);

        } finally {

            unsubscribe();
        }
    });

});

describe("Axios CSRF Configuration", () => {

    function getClientConfiguration(index) {

        const configuration =
            mocks.clientConfigurations[index];

        expect(configuration).toBeDefined();

        return configuration;
    }


    it("configures CSRF protection for the main client", () => {

        const config =
            getClientConfiguration(0);

        expect(

            config.headers.post[
                "X-CSRF-Protection"
            ]

        ).toBe("1");
    });


    it("configures CSRF protection for the session client", () => {

        const config =
            getClientConfiguration(1);

        expect(

            config.headers.post[
                "X-CSRF-Protection"
            ]

        ).toBe("1");
    });


    it("configures all protected HTTP methods", () => {

        for (const index of [0, 1]) {

            const config =
                getClientConfiguration(index);

            for (const method of [

                "post",

                "put",

                "patch",

                "delete"

            ]) {

                expect(

                    config.headers[method][
                        "X-CSRF-Protection"
                    ]

                ).toBe("1");
            }
        }
    });


    it("does not configure CSRF headers for safe methods", () => {

        for (const index of [0, 1]) {

            const config =
                getClientConfiguration(index);

            for (const method of [

                "get",

                "head",

                "options"

            ]) {

                expect(

                    config.headers[method]?.[
                        "X-CSRF-Protection"
                    ]

                ).toBeUndefined();
            }

            expect(

                config.headers.common?.[
                    "X-CSRF-Protection"
                ]

            ).toBeUndefined();
        }
    });


    it("preserves credentialed authentication requests", () => {

        for (const index of [0, 1]) {

            const config =
                getClientConfiguration(index);

            expect(
                config.withCredentials
            ).toBe(true);
        }
    });

});
