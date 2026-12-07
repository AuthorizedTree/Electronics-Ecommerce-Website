
import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from "vitest";

const mocks = vi.hoisted(() => {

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
        post: vi.fn()
    };

    return {
        api,
        sessionApi
    };
});

vi.mock("axios", () => ({

    default: {
        create: vi.fn()
            .mockReturnValueOnce(mocks.api)
            .mockReturnValueOnce(mocks.sessionApi)
    }
}));

import {
    refreshAccessToken,
    endSessionRequest,
    subscribeToSessionExpired
} from "../../services/api.js";

const requestHandler =
    mocks.api.interceptors.request.use
        .mock.calls[0][0];

const responseErrorHandler =
    mocks.api.interceptors.response.use
        .mock.calls[0][1];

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
            _retry: retry
        })
    };
}

describe("Axios Session Renewal", () => {

    beforeEach(() => {

        mocks.api.mockReset();

        mocks.sessionApi.post.mockReset();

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

    it("shares one refresh across simultaneous requests", async () => {

        await Promise.all([
            refreshAccessToken(),
            refreshAccessToken(),
            refreshAccessToken()
        ]);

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

        expect(mocks.sessionApi.post)
            .toHaveBeenCalledWith("/auth/refresh");

        expect(mocks.api)
            .toHaveBeenCalledTimes(1);

        expect(result.data).toBe("success");
    });

    it("does not retry a request twice", async () => {

        await expect(
            responseErrorHandler(
                createError({ retry: true })
            )
        ).rejects.toBeDefined();

        expect(mocks.sessionApi.post)
            .not.toHaveBeenCalled();
    });

    it("does not refresh after failed login", async () => {

        await expect(
            responseErrorHandler(
                createError({
                    method: "post",
                    url: "/auth/login"
                })
            )
        ).rejects.toBeDefined();

        expect(mocks.sessionApi.post)
            .not.toHaveBeenCalled();
    });

    it("does not refresh forbidden requests", async () => {

        await expect(
            responseErrorHandler(
                createError({ status: 403 })
            )
        ).rejects.toBeDefined();

        expect(mocks.sessionApi.post)
            .not.toHaveBeenCalled();
    });

    it("notifies listeners when refresh is rejected", async () => {

        const listener = vi.fn();

        const unsubscribe =
            subscribeToSessionExpired(listener);

        mocks.sessionApi.post.mockRejectedValue({
            response: {
                status: 401
            }
        });

        try {

            await expect(
                refreshAccessToken()
            ).rejects.toBeDefined();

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

        mocks.sessionApi.post.mockRejectedValue({
            code: "ERR_NETWORK"
        });

        try {

            await expect(
                refreshAccessToken()
            ).rejects.toBeDefined();

            expect(listener)
                .not.toHaveBeenCalled();

        } finally {

            unsubscribe();
        }
    });

    it("sends logout requests without refreshing", async () => {

        await endSessionRequest();

        expect(mocks.sessionApi.post)
            .toHaveBeenCalledTimes(1);

        expect(mocks.sessionApi.post)
            .toHaveBeenCalledWith("/auth/logout");
    });
});
