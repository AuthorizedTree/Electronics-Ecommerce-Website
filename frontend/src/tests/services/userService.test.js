
import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from "vitest";

import api from "../../services/api.js";

import {
    getProfile,
    updateProfile,
    changePassword,
    getSessions,
    revokeSession,
    revokeOtherSessions
} from "../../services/userService.js";

// Mock the Axios API client
vi.mock("../../services/api.js", () => ({

    default: {
        get: vi.fn(),
        patch: vi.fn(),
        delete: vi.fn()
    }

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
    role: "CUSTOMER"

};

function createResponse(data) {

    return {
        data: {
            success: true,
            data
        }
    };
}

describe("User Account Service", () => {

    beforeEach(() => {

        vi.resetAllMocks();

    });

    it("retrieves the authenticated profile", async () => {

        api.get.mockResolvedValue(
            createResponse(mockUser)
        );

        const result = await getProfile();

        expect(api.get).toHaveBeenCalledWith(
            "/users/profile"
        );

        expect(result).toEqual(mockUser);
    });

    it("updates personal information", async () => {

        const values = {
            firstName: "Updated",
            lastName: "Customer"
        };

        api.patch.mockResolvedValue(

            createResponse({
                ...mockUser,
                ...values
            })

        );

        const result = await updateProfile(values);

        expect(api.patch).toHaveBeenCalledWith(
            "/users/profile",
            values
        );

        expect(result.firstName).toBe("Updated");
    });

    it("submits password changes", async () => {

        const values = {
            currentPassword: "ExamplePassword123!",
            newPassword: "UpdatedExamplePassword456!"
        };

        api.patch.mockResolvedValue(

            createResponse({
                passwordChanged: true,
                revokedSessions: 2
            })

        );

        const result = await changePassword(values);

        expect(api.patch).toHaveBeenCalledWith(
            "/users/password",
            values
        );

        expect(result.passwordChanged).toBe(true);
    });

    it("retrieves active sessions", async () => {

        const sessions = [

            {
                id: "session-one",
                isCurrent: true
            },

            {
                id: "session-two",
                isCurrent: false
            }

        ];

        api.get.mockResolvedValue(
            createResponse(sessions)
        );

        const result = await getSessions();

        expect(api.get).toHaveBeenCalledWith(
            "/users/sessions"
        );

        expect(result).toEqual(sessions);
    });

    it("revokes an individual session", async () => {

        api.delete.mockResolvedValue(

            createResponse({
                revoked: true,
                sessionId: "session-two"
            })

        );

        const result = await revokeSession(
            "session-two"
        );

        expect(api.delete).toHaveBeenCalledWith(
            "/users/sessions/session-two"
        );

        expect(result.revoked).toBe(true);
    });

    it("revokes all other sessions", async () => {

        api.delete.mockResolvedValue(

            createResponse({
                revokedSessions: 2
            })

        );

        const result =
            await revokeOtherSessions();

        expect(api.delete).toHaveBeenCalledWith(
            "/users/sessions/others"
        );

        expect(result.revokedSessions).toBe(2);
    });

    it("propagates profile retrieval failures", async () => {

        const error = new Error("Network error");

        api.get.mockRejectedValue(error);

        await expect(
            getProfile()
        ).rejects.toBe(error);
    });

    it("propagates profile update failures", async () => {

        const error = {
            response: {
                status: 400
            }
        };

        api.patch.mockRejectedValue(error);

        await expect(

            updateProfile({
                firstName: "",
                lastName: "Customer"
            })

        ).rejects.toBe(error);
    });

    it("propagates incorrect password errors", async () => {

        const error = {
            response: {
                status: 400,
                data: {
                    message: "Current password is incorrect."
                }
            }
        };

        api.patch.mockRejectedValue(error);

        await expect(

            changePassword({
                currentPassword: "incorrect",
                newPassword: "UpdatedExamplePassword456!"
            })

        ).rejects.toBe(error);
    });

    it("propagates session retrieval failures", async () => {

        const error = new Error(
            "Session retrieval failed"
        );

        api.get.mockRejectedValue(error);

        await expect(
            getSessions()
        ).rejects.toBe(error);
    });

    it("propagates individual revocation failures", async () => {

        const error = {
            response: {
                status: 404
            }
        };

        api.delete.mockRejectedValue(error);

        await expect(
            revokeSession("unknown-session")
        ).rejects.toBe(error);
    });

    it("propagates other-session revocation failures", async () => {

        const error = new Error(
            "Unable to revoke sessions"
        );

        api.delete.mockRejectedValue(error);

        await expect(
            revokeOtherSessions()
        ).rejects.toBe(error);
    });

});
