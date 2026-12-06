
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
    loginUser,
    AuthError
} from "../../services/authService.js";

const validLogin = {
    email: "customer@example.com",
    password: "ExamplePassword123!"
};

const mockUser = {
    id: "test-user-id",
    firstName: "Test",
    lastName: "Customer",
    email: "customer@example.com",
    passwordHash: "mock-password-hash",
    role: "CUSTOMER",
    isActive: true,
    emailVerified: false,
    createdAt: new Date(),
    updatedAt: new Date()
};

function createMockDependencies(
    user = mockUser
) {

    const calls = {
        findUnique: [],
        verify: [],
        updateMany: [],
        hash: []
    };

    const db = {
        user: {

            async findUnique(options) {
                calls.findUnique.push(options);
                return user;
            },

            async updateMany(options) {
                calls.updateMany.push(options);
                return { count: 1 };
            }
        }
    };

    const verify = async (
        password,
        passwordHash
    ) => {

        calls.verify.push({
            password,
            passwordHash
        });

        return (
            password === validLogin.password &&
            passwordHash === mockUser.passwordHash
        );
    };

    const hash = async (password) => {
        calls.hash.push(password);
        return "upgraded-password-hash";
    };

    return {
        db,
        verify,
        hash,
        needsRehash: () => false,
        getDummyHash: async () =>
            "dummy-password-hash",
        calls
    };
}

function assertInvalidCredentials(error) {
    assert.ok(error instanceof AuthError);
    assert.equal(error.statusCode, 401);
    assert.equal(
        error.message,
        "Invalid email or password."
    );

    return true;
}

describe("Login Service", () => {

    it("authenticates valid credentials", async () => {
        const dependencies =
            createMockDependencies();

        const user = await loginUser(
            validLogin,
            dependencies
        );

        assert.equal(user.id, mockUser.id);
        assert.equal(user.email, mockUser.email);
    });

    it("rejects incorrect passwords", async () => {
        const dependencies =
            createMockDependencies();

        await assert.rejects(
            () => loginUser({
                ...validLogin,
                password: "IncorrectPassword!"
            }, dependencies),

            assertInvalidCredentials
        );
    });

    it("rejects nonexistent accounts", async () => {
        const dependencies =
            createMockDependencies(null);

        await assert.rejects(
            () => loginUser(
                validLogin,
                dependencies
            ),

            assertInvalidCredentials
        );
    });

    it("rejects inactive accounts", async () => {
        const dependencies =
            createMockDependencies({
                ...mockUser,
                isActive: false
            });

        await assert.rejects(
            () => loginUser(
                validLogin,
                dependencies
            ),

            assertInvalidCredentials
        );
    });

    it("does not expose password hashes", async () => {
        const dependencies =
            createMockDependencies();

        const user = await loginUser(
            validLogin,
            dependencies
        );

        assert.equal(
            Object.hasOwn(user, "passwordHash"),
            false
        );
    });

    it("normalizes email before database lookup", async () => {
        const dependencies =
            createMockDependencies();

        await loginUser({
            ...validLogin,
            email: " CUSTOMER@EXAMPLE.COM "
        }, dependencies);

        assert.equal(
            dependencies.calls.findUnique[0]
                .where.email,

            "customer@example.com"
        );
    });

    it("performs dummy verification for missing accounts", async () => {
        const dependencies =
            createMockDependencies(null);

        await assert.rejects(
            () => loginUser(
                validLogin,
                dependencies
            ),

            assertInvalidCredentials
        );

        assert.equal(
            dependencies.calls.verify.length,
            1
        );

        assert.equal(
            dependencies.calls.verify[0].passwordHash,
            "dummy-password-hash"
        );
    });

    it("does not rehash current password hashes", async () => {
        const dependencies =
            createMockDependencies();

        await loginUser(
            validLogin,
            dependencies
        );

        assert.equal(
            dependencies.calls.updateMany.length,
            0
        );

        assert.equal(
            dependencies.calls.hash.length,
            0
        );
    });

    it("upgrades outdated password hashes", async () => {
        const dependencies =
            createMockDependencies();

        dependencies.needsRehash = () => true;

        await loginUser(
            validLogin,
            dependencies
        );

        assert.equal(
            dependencies.calls.hash.length,
            1
        );

        assert.equal(
            dependencies.calls.updateMany[0]
                .data.passwordHash,

            "upgraded-password-hash"
        );

        assert.equal(
            dependencies.calls.updateMany[0]
                .where.passwordHash,

            mockUser.passwordHash
        );
    });

    it("does not rehash after failed authentication", async () => {
        const dependencies =
            createMockDependencies();

        dependencies.needsRehash = () => true;

        await assert.rejects(
            () => loginUser({
                ...validLogin,
                password: "WrongPassword!"
            }, dependencies),

            assertInvalidCredentials
        );

        assert.equal(
            dependencies.calls.hash.length,
            0
        );
    });

    it("rejects concurrent password changes during rehashing", async () => {
        const dependencies =
            createMockDependencies();

        dependencies.needsRehash = () => true;

        dependencies.db.user.updateMany =
            async () => ({ count: 0 });

        await assert.rejects(
            () => loginUser(
                validLogin,
                dependencies
            ),

            assertInvalidCredentials
        );
    });

    it("returns the existing user role", async () => {
        const dependencies =
            createMockDependencies({
                ...mockUser,
                role: "SELLER"
            });

        const user = await loginUser(
            validLogin,
            dependencies
        );

        assert.equal(user.role, "SELLER");
    });

    it("propagates unexpected database errors", async () => {
        const dependencies =
            createMockDependencies();

        dependencies.db.user.findUnique =
            async () => {
                throw new Error(
                    "Database unavailable"
                );
            };

        await assert.rejects(
            () => loginUser(
                validLogin,
                dependencies
            ),

            /Database unavailable/
        );
    });
});
