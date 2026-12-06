
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
    getMe
} from "../../controllers/authController.js";

const mockUser = {
    id: "test-user-id",
    firstName: "Test",
    lastName: "Customer",
    email: "customer@example.com",
    role: "CUSTOMER",
    isActive: true,
    emailVerified: false
};

function createMockResponse() {

    return {
        statusCode: 200,
        body: null,
        headers: {},

        status(code) {
            this.statusCode = code;
            return this;
        },

        json(body) {
            this.body = body;
            return this;
        },

        set(name, value) {
            this.headers[name] = value;
            return this;
        }
    };
}

describe("Current User Controller", () => {

    it("returns the authenticated user", () => {

        const req = {
            user: mockUser
        };

        const res =
            createMockResponse();

        getMe(req, res);

        assert.equal(
            res.statusCode,
            200
        );

        assert.equal(
            res.body.success,
            true
        );

        assert.deepEqual(
            res.body.data.user,
            mockUser
        );
    });

    it("rejects requests without an authenticated user", () => {

        const req = {};

        const res =
            createMockResponse();

        getMe(req, res);

        assert.equal(
            res.statusCode,
            401
        );

        assert.deepEqual(
            res.body,
            {
                success: false,
                message: "Authentication required."
            }
        );
    });

    it("prevents caching current user responses", () => {

        const req = {
            user: mockUser
        };

        const res =
            createMockResponse();

        getMe(req, res);

        assert.equal(
            res.headers["Cache-Control"],
            "no-store"
        );
    });

    it("returns the current authenticated role", () => {

        const req = {
            user: {
                ...mockUser,
                role: "ADMIN"
            }
        };

        const res =
            createMockResponse();

        getMe(req, res);

        assert.equal(
            res.body.data.user.role,
            "ADMIN"
        );
    });

    it("does not return authentication cookies", () => {

        const req = {
            user: mockUser,

            cookies: {
                access_token: "mock-access-token",
                refresh_token: "mock-refresh-token"
            }
        };

        const res =
            createMockResponse();

        getMe(req, res);

        const response =
            JSON.stringify(res.body);

        assert.equal(
            response.includes(
                "mock-access-token"
            ),
            false
        );

        assert.equal(
            response.includes(
                "mock-refresh-token"
            ),
            false
        );
    });
});
