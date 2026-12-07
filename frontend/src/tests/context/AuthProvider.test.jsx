
import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from "vitest";

import {
    renderHook,
    waitFor,
    act,
    render,
    screen
} from "@testing-library/react";

import AuthProvider from
    "../../context/AuthProvider.jsx";

import useAuth from
    "../../hooks/useAuth.js";

import {
    registerUser,
    loginUser,
    getCurrentUser,
    logoutUser
} from "../../services/authService.js";

vi.mock("../../services/authService.js", () => ({

    registerUser: vi.fn(),

    loginUser: vi.fn(),

    getCurrentUser: vi.fn(),

    logoutUser: vi.fn()

}));

vi.mock(
    "../../utils/authSessionCoordinator.js",
    async importOriginal => {

        const original = await importOriginal();

        return {

            ...original,

            subscribeToAuthEvents:
                vi.fn(() => () => {})

        };
    }
);

const mockUser = {
    id: "test-user-id",
    firstName: "Test",
    lastName: "Customer",
    email: "customer@example.com",
    role: "CUSTOMER",
    isActive: true,
    emailVerified: false
};

const credentials = {
    email: "customer@example.com",
    password: "ExamplePassword123!"
};

const registrationData = {
    firstName: "Test",
    lastName: "Customer",
    ...credentials
};

const unauthorizedError = {
    response: {
        status: 401
    }
};

function wrapper({ children }) {

    return (
        <AuthProvider>
            {children}
        </AuthProvider>
    );
}

async function renderAuth() {

    const hook = renderHook(
        () => useAuth(),
        { wrapper }
    );

    await waitFor(() => {

        expect(
            hook.result.current.isLoading
        ).toBe(false);

    });

    return hook;
}

describe("Authentication Context", () => {

    beforeEach(() => {

        vi.resetAllMocks();

        getCurrentUser.mockRejectedValue(
            unauthorizedError
        );

    });

    it("renders child components", async () => {

        render(
            <AuthProvider>
                <div>ElectronicsHub</div>
            </AuthProvider>
        );

        expect(
            screen.getByText("ElectronicsHub")
        ).toBeTruthy();

        await waitFor(() => {

            expect(
                getCurrentUser
            ).toHaveBeenCalled();

        });

    });

    it("starts with a loading state", async () => {

        let resolveSession;

        getCurrentUser.mockReturnValue(
            new Promise(resolve => {
                resolveSession = resolve;
            })
        );

        const { result } = renderHook(
            () => useAuth(),
            { wrapper }
        );

        expect(
            result.current.isLoading
        ).toBe(true);

        await act(async () => {

            resolveSession(mockUser);

        });

        expect(
            result.current.isLoading
        ).toBe(false);

    });

    it("checks the session on initialization", async () => {

        await renderAuth();

        expect(
            getCurrentUser
        ).toHaveBeenCalled();

    });

    it("restores an authenticated user", async () => {

        getCurrentUser.mockResolvedValue(
            mockUser
        );

        const { result } =
            await renderAuth();

        expect(
            result.current.user
        ).toEqual(mockUser);

        expect(
            result.current.isAuthenticated
        ).toBe(true);

    });

    it("handles unauthenticated visitors", async () => {

        const { result } =
            await renderAuth();

        expect(
            result.current.user
        ).toBeNull();

        expect(
            result.current.isAuthenticated
        ).toBe(false);

    });

    it("does not display errors for missing sessions", async () => {

        const { result } =
            await renderAuth();

        expect(
            result.current.error
        ).toBeNull();

    });

    it("handles session network errors", async () => {

        getCurrentUser.mockRejectedValue({
            code: "ERR_NETWORK"
        });

        const { result } =
            await renderAuth();

        expect(
            result.current.error.code
        ).toBe("NETWORK_ERROR");

        expect(
            result.current.isAuthenticated
        ).toBe(false);

    });

    it("logs in successfully", async () => {

        loginUser.mockResolvedValue({
            user: mockUser,
            session: {
                id: "test-session-id"
            }
        });

        const { result } =
            await renderAuth();

        await act(async () => {

            await result.current.login(
                credentials
            );

        });

        expect(
            loginUser
        ).toHaveBeenCalledWith(credentials);

        expect(
            result.current.user
        ).toEqual(mockUser);

        expect(
            result.current.isAuthenticated
        ).toBe(true);

    });

    it("handles unsuccessful login attempts", async () => {

        loginUser.mockRejectedValue(
            unauthorizedError
        );

        const { result } =
            await renderAuth();

        await act(async () => {

            await expect(
                result.current.login(
                    credentials
                )
            ).rejects.toBe(unauthorizedError);

        });

        expect(
            result.current.error.code
        ).toBe("UNAUTHORIZED");

        expect(
            result.current.isAuthenticated
        ).toBe(false);

    });

    it("tracks login loading state", async () => {

        let resolveLogin;

        loginUser.mockReturnValue(
            new Promise(resolve => {
                resolveLogin = resolve;
            })
        );

        const { result } =
            await renderAuth();

        let loginPromise;

        act(() => {

            loginPromise =
                result.current.login(
                    credentials
                );

        });

        expect(
            result.current.isAuthenticating
        ).toBe(true);

        await act(async () => {

            resolveLogin({
                user: mockUser
            });

            await loginPromise;

        });

        expect(
            result.current.isAuthenticating
        ).toBe(false);

    });

    it("registers a new user", async () => {

        registerUser.mockResolvedValue({
            user: mockUser
        });

        const { result } =
            await renderAuth();

        await act(async () => {

            await result.current.register(
                registrationData
            );

        });

        expect(
            registerUser
        ).toHaveBeenCalledWith(
            registrationData
        );

    });

    it("does not automatically authenticate after registration", async () => {

        registerUser.mockResolvedValue({
            user: mockUser
        });

        const { result } =
            await renderAuth();

        await act(async () => {

            await result.current.register(
                registrationData
            );

        });

        expect(
            result.current.user
        ).toBeNull();

        expect(
            result.current.isAuthenticated
        ).toBe(false);

    });

    it("handles duplicate registration errors", async () => {

        const conflictError = {
            response: {
                status: 409
            }
        };

        registerUser.mockRejectedValue(
            conflictError
        );

        const { result } =
            await renderAuth();

        await act(async () => {

            await expect(
                result.current.register(
                    registrationData
                )
            ).rejects.toBe(conflictError);

        });

        expect(
            result.current.error.code
        ).toBe("CONFLICT");

    });

    it("identifies customer accounts", async () => {

        getCurrentUser.mockResolvedValue(
            mockUser
        );

        const { result } =
            await renderAuth();

        expect(
            result.current.isCustomer
        ).toBe(true);

        expect(
            result.current.isSeller
        ).toBe(false);

        expect(
            result.current.isAdmin
        ).toBe(false);

    });

    it("identifies seller accounts", async () => {

        getCurrentUser.mockResolvedValue({
            ...mockUser,
            role: "SELLER"
        });

        const { result } =
            await renderAuth();

        expect(
            result.current.isSeller
        ).toBe(true);

        expect(
            result.current.isAdmin
        ).toBe(false);

    });

    it("identifies administrator accounts", async () => {

        getCurrentUser.mockResolvedValue({
            ...mockUser,
            role: "ADMIN"
        });

        const { result } =
            await renderAuth();

        expect(
            result.current.isAdmin
        ).toBe(true);

        expect(
            result.current.isSeller
        ).toBe(false);

    });

    it("supports manual session verification", async () => {

        const { result } =
            await renderAuth();

        getCurrentUser.mockResolvedValue(
            mockUser
        );

        await act(async () => {

            await result.current.checkSession();

        });

        expect(
            result.current.isAuthenticated
        ).toBe(true);

        expect(
            result.current.user
        ).toEqual(mockUser);

    });

    it("clears user state when a session becomes invalid", async () => {

        getCurrentUser.mockResolvedValue(
            mockUser
        );

        const { result } =
            await renderAuth();

        getCurrentUser.mockRejectedValue(
            unauthorizedError
        );

        await act(async () => {

            await result.current.checkSession();

        });

        expect(
            result.current.user
        ).toBeNull();

        expect(
            result.current.isAuthenticated
        ).toBe(false);

    });

    it("clears authentication errors", async () => {

        getCurrentUser.mockRejectedValue({
            code: "ERR_NETWORK"
        });

        const { result } =
            await renderAuth();

        expect(
            result.current.error
        ).not.toBeNull();

        act(() => {

            result.current.clearError();

        });

        expect(
            result.current.error
        ).toBeNull();

    });

    it("prevents outdated session checks from overwriting login", async () => {

        let rejectSession;

        getCurrentUser.mockReturnValue(
            new Promise((resolve, reject) => {
                rejectSession = reject;
            })
        );

        loginUser.mockResolvedValue({
            user: mockUser
        });

        const { result } = renderHook(
            () => useAuth(),
            { wrapper }
        );

        await act(async () => {

            await result.current.login(
                credentials
            );

        });

        await act(async () => {

            rejectSession(
                unauthorizedError
            );

        });

        expect(
            result.current.user
        ).toEqual(mockUser);

        expect(
            result.current.isAuthenticated
        ).toBe(true);

    });

    it("prevents simultaneous authentication actions", async () => {

        let resolveLogin;

        loginUser.mockReturnValue(
            new Promise(resolve => {
                resolveLogin = resolve;
            })
        );

        const { result } =
            await renderAuth();

        let loginPromise;

        act(() => {

            loginPromise =
                result.current.login(
                    credentials
                );

        });

        await act(async () => {

            await expect(
                result.current.login(
                    credentials
                )
            ).rejects.toThrow(
                "An authentication request is already in progress."
            );

        });

        await act(async () => {

            resolveLogin({
                user: mockUser
            });

            await loginPromise;

        });

        expect(
            loginUser
        ).toHaveBeenCalledTimes(1);

    });

    it("rejects useAuth outside AuthProvider", () => {

        expect(() => {

            renderHook(() => useAuth());

        }).toThrow(
            "useAuth must be used within an AuthProvider."
        );

    });

    it("clears authenticated state after logout", async () => {

        getCurrentUser.mockResolvedValue(mockUser);

        logoutUser.mockResolvedValue(undefined);

        const { result } = await renderAuth();

        await act(async () => {

            await result.current.logout();
        });

        expect(logoutUser)
            .toHaveBeenCalledTimes(1);

        expect(result.current.user).toBeNull();

        expect(
            result.current.isAuthenticated
        ).toBe(false);
    });

    it("tracks logout loading state", async () => {

        getCurrentUser.mockResolvedValue(mockUser);

        let resolveLogout;

        logoutUser.mockReturnValue(
            new Promise(resolve => {
                resolveLogout = resolve;
            })
        );

        const { result } = await renderAuth();

        let logoutPromise;

        act(() => {
            logoutPromise = result.current.logout();
        });

        expect(
            result.current.isSigningOut
        ).toBe(true);

        await act(async () => {

            resolveLogout();

            await logoutPromise;
        });

        expect(
            result.current.isSigningOut
        ).toBe(false);
    });

    it("handles unsuccessful logout requests", async () => {

        getCurrentUser.mockResolvedValue(mockUser);

        const error = {
            code: "ERR_NETWORK"
        };

        logoutUser.mockRejectedValue(error);

        const { result } = await renderAuth();

        await act(async () => {

            await expect(
                result.current.logout()
            ).rejects.toBe(error);
        });

        expect(result.current.error.code)
            .toBe("NETWORK_ERROR");

        expect(result.current.user)
            .toEqual(mockUser);

        expect(result.current.isSigningOut)
            .toBe(false);
    });

    it("resets role indicators after logout", async () => {

        getCurrentUser.mockResolvedValue({
            ...mockUser,
            role: "ADMIN"
        });

        logoutUser.mockResolvedValue(undefined);

        const { result } = await renderAuth();

        expect(result.current.isAdmin).toBe(true);

        await act(async () => {

            await result.current.logout();
        });

        expect(result.current.isAdmin).toBe(false);
        expect(result.current.isSeller).toBe(false);
        expect(result.current.isCustomer).toBe(false);
    });


});
