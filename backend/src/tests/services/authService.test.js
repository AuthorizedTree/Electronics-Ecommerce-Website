
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
    registerUser,
    AuthError
} from "../../services/authService.js";

const validUser = {
    firstName: "Test",
    lastName: "Customer",
    email: "customer@example.com",
    password: "ExamplePassword123!"
};

function createMockDependencies() {

    const calls = [];

    const db = {
        user: {
            async create(options) {

                calls.push(options);

                // Simulate Prisma's select behavior
                const record = {
                    id: "test-user-id",
                    ...options.data
                };

                return Object.fromEntries(
                    Object.keys(options.select)
                        .filter((key) => options.select[key])
                        .map((key) => [key, record[key]])
                );
            }
        }
    };

    const hash = async () =>
        "mock-password-hash";

    return {
        db,
        hash,
        calls
    };
}

describe("Registration Service", () => {

    it("creates a customer account", async () => {
        const dependencies =
            createMockDependencies();

        const user = await registerUser(
            validUser,
            dependencies
        );

        assert.equal(user.role, "CUSTOMER");
        assert.equal(user.email, validUser.email);
    });

    it("stores a password hash instead of plaintext", async () => {
        const dependencies =
            createMockDependencies();

        await registerUser(validUser, dependencies);

        const data =
            dependencies.calls[0].data;

        assert.equal(
            data.passwordHash,
            "mock-password-hash"
        );

        assert.equal(
            Object.hasOwn(data, "password"),
            false
        );
    });

    it("does not return the password hash", async () => {
        const dependencies =
            createMockDependencies();

        const user = await registerUser(
            validUser,
            dependencies
        );

        assert.equal(
            Object.hasOwn(user, "passwordHash"),
            false
        );
    });

    it("normalizes email addresses", async () => {
        const dependencies =
            createMockDependencies();

        const user = await registerUser({
            ...validUser,
            email: " CUSTOMER@EXAMPLE.COM "
        }, dependencies);

        assert.equal(
            user.email,
            "customer@example.com"
        );
    });

    it("prevents elevated role assignment", async () => {
        const dependencies =
            createMockDependencies();

        const user = await registerUser({
            ...validUser,
            role: "ADMIN"
        }, dependencies);

        assert.equal(user.role, "CUSTOMER");
    });

    it("creates unverified accounts", async () => {
        const dependencies =
            createMockDependencies();

        const user = await registerUser(
            validUser,
            dependencies
        );

        assert.equal(user.emailVerified, false);
    });

    it("handles duplicate account errors", async () => {
        const dependencies =
            createMockDependencies();

        dependencies.db.user.create = async () => {
            const error = new Error(
                "Unique constraint violation"
            );

            error.code = "P2002";

            throw error;
        };

        await assert.rejects(
            () => registerUser(validUser, dependencies),
            (error) => {
                assert.ok(error instanceof AuthError);
                assert.equal(error.statusCode, 409);
                return true;
            }
        );
    });

    it("propagates unexpected database errors", async () => {
        const dependencies =
            createMockDependencies();

        dependencies.db.user.create = async () => {
            throw new Error("Database unavailable");
        };

        await assert.rejects(
            () => registerUser(validUser, dependencies),
            /Database unavailable/
        );
    });
});
