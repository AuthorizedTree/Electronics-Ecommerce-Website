
import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from "vitest";

import api, {
    refreshAccessToken,
    endSessionRequest
} from "../../services/api.js";

import {
    registerUser,
    loginUser,
    getCurrentUser,
    checkCustomerAccess,
    checkSellerAccess,
    checkAdminAccess,
    refreshSession,
    logoutUser
} from "../../services/authService.js";

// Replace the Axios client with mocked functions
vi.mock("../../services/api.js", () => ({
    default: {
        post: vi.fn(),
        get: vi.fn()
    },

    refreshAccessToken: vi.fn(),
    endSessionRequest: vi.fn()
}));

// Mock cross-tab authentication coordination
vi.mock(
    "../../utils/authSessionCoordinator.js",
    async importOriginal => {

        const original = await importOriginal();

        return {

            ...original,

            getAuthBoundary: vi.fn(
                () => "test-boundary"
            ),

            assertAuthBoundary: vi.fn(),

            advanceAuthBoundary: vi.fn(
                () => "new-test-boundary"
            ),

            publishAuthEvent: vi.fn(),

            runCoordinatedAuthOperation:
                vi.fn(operation => operation())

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

const registrationData = {
    firstName: "Test",
    lastName: "Customer",
    email: "customer@example.com",
    password: "ExamplePassword123!"
};

const loginData = {
    email: "customer@example.com",
    password: "ExamplePassword123!"
};

describe("Frontend Authentication Service", () => {

    beforeEach(() => {
        vi.resetAllMocks();
    });

    it("registers users using the correct endpoint", async () => {

        api.post.mockResolvedValue({
            data: {
                success: true,
                data: {
                    user: mockUser
                }
            }
        });

        const result =
            await registerUser(registrationData);

        expect(api.post).toHaveBeenCalledWith(
            "/auth/register",
            registrationData
        );

        expect(result.user).toEqual(mockUser);
    });

    it("excludes unsupported registration fields", async () => {

        api.post.mockResolvedValue({
            data: {
                data: {
                    user: mockUser
                }
            }
        });

        await registerUser({
            ...registrationData,
            role: "ADMIN",
            emailVerified: true
        });

        expect(api.post).toHaveBeenCalledWith(
            "/auth/register",
            registrationData
        );
    });

    it("logs in using the correct endpoint", async () => {

        const mockSession = {
            id: "test-session-id",
            expiresAt: "2026-12-31T00:00:00Z"
        };

        api.post.mockResolvedValue({
            data: {
                success: true,
                data: {
                    user: mockUser,
                    session: mockSession
                }
            }
        });

        const result =
            await loginUser(loginData);

        expect(api.post).toHaveBeenCalledWith(
            "/auth/login",
            loginData
        );

        expect(result.user).toEqual(mockUser);

        expect(result.session).toEqual(
            mockSession
        );
    });

    it("excludes unsupported login fields", async () => {

        api.post.mockResolvedValue({
            data: {
                data: {
                    user: mockUser
                }
            }
        });

        await loginUser({
            ...loginData,
            role: "ADMIN"
        });

        expect(api.post).toHaveBeenCalledWith(
            "/auth/login",
            loginData
        );
    });

    it("retrieves the authenticated user", async () => {

        api.get.mockResolvedValue({
            data: {
                success: true,
                data: {
                    user: mockUser
                }
            }
        });

        const result =
            await getCurrentUser();

        expect(api.get).toHaveBeenCalledWith(
            "/auth/me"
        );

        expect(result).toEqual(mockUser);
    });

    it("checks customer access", async () => {

        const mockAccess = {
            role: "CUSTOMER",
            resource: "CUSTOMER"
        };

        api.get.mockResolvedValue({
            data: {
                data: mockAccess
            }
        });

        const result =
            await checkCustomerAccess();

        expect(api.get).toHaveBeenCalledWith(
            "/access/customer"
        );

        expect(result).toEqual(mockAccess);
    });

    it("checks seller access", async () => {

        const mockAccess = {
            role: "SELLER",
            resource: "SELLER"
        };

        api.get.mockResolvedValue({
            data: {
                data: mockAccess
            }
        });

        const result =
            await checkSellerAccess();

        expect(api.get).toHaveBeenCalledWith(
            "/access/seller"
        );

        expect(result).toEqual(mockAccess);
    });

    it("checks administrator access", async () => {

        const mockAccess = {
            role: "ADMIN",
            resource: "ADMIN"
        };

        api.get.mockResolvedValue({
            data: {
                data: mockAccess
            }
        });

        const result =
            await checkAdminAccess();

        expect(api.get).toHaveBeenCalledWith(
            "/access/admin"
        );

        expect(result).toEqual(mockAccess);
    });

    it("propagates registration conflicts", async () => {

        const error = {
            response: {
                status: 409
            }
        };

        api.post.mockRejectedValue(error);

        await expect(
            registerUser(registrationData)
        ).rejects.toBe(error);
    });

    it("propagates unsuccessful login errors", async () => {

        const error = {
            response: {
                status: 401
            }
        };

        api.post.mockRejectedValue(error);

        await expect(
            loginUser(loginData)
        ).rejects.toBe(error);
    });

    it("propagates expired session errors", async () => {

        const error = {
            response: {
                status: 401
            }
        };

        api.get.mockRejectedValue(error);

        await expect(
            getCurrentUser()
        ).rejects.toBe(error);
    });

    it("propagates insufficient permission errors", async () => {

        const error = {
            response: {
                status: 403
            }
        };

        api.get.mockRejectedValue(error);

        await expect(
            checkAdminAccess()
        ).rejects.toBe(error);
    });

    it("delegates session renewal to the API client", async () => {

        const session = {
            id: "test-session-id"
        };

        refreshAccessToken.mockResolvedValue({
            session
        });

        const result = await refreshSession();

        expect(refreshAccessToken)
            .toHaveBeenCalledTimes(1);

        expect(result.session).toEqual(session);
    });

    it("delegates logout to the API client", async () => {

        endSessionRequest.mockResolvedValue(undefined);

        await logoutUser();

        expect(endSessionRequest)
            .toHaveBeenCalledTimes(1);
    });

    it("propagates logout failures", async () => {

        const error = {
            code: "ERR_NETWORK"
        };

        endSessionRequest.mockRejectedValue(error);

        await expect(
            logoutUser()
        ).rejects.toBe(error);
    });
});
