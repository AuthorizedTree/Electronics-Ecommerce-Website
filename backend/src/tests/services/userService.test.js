
import "dotenv/config";

import {
    describe,
    it
} from "node:test";

import assert from "node:assert/strict";

import {
    getUserProfile,
    updateUserProfile
} from "../../services/userService.js";

function createMockDependencies() {

    const user = {

        id: "10000000-0000-4000-8000-000000000001",

        firstName: "Test",
        lastName: "Customer",
        email: "customer@example.com",

        role: "CUSTOMER",

        isActive: true,

        emailVerified: false,

        passwordHash: "mock-password-hash"

    };

    const operations = [];

    function selectFields(record, select) {

        return Object.fromEntries(

            Object.entries(record).filter(

                ([key]) => select[key] === true

            )

        );
    }

    const db = {

        user: {

            findUnique: async operation => {

                operations.push(operation);

                if (operation.where.id !== user.id) {
                    return null;
                }

                return selectFields(
                    user,
                    operation.select
                );
            },

            update: async operation => {

                operations.push(operation);

                if (
                    operation.where.id !== user.id ||
                    !user.isActive
                ) {

                    const error =
                        new Error("User not found.");

                    error.code = "P2025";

                    throw error;
                }

                Object.assign(
                    user,
                    operation.data
                );

                return selectFields(
                    user,
                    operation.select
                );
            }

        }

    };

    return {

        user,
        operations,

        dependencies: { db }

    };
}

describe("User Profile Service", () => {

    it("retrieves the authenticated user's profile", async () => {

        const fixture = createMockDependencies();

        const result = await getUserProfile(

            fixture.user.id,

            fixture.dependencies

        );

        assert.equal(
            result.email,
            fixture.user.email
        );
    });

    it("excludes password hashes", async () => {

        const fixture = createMockDependencies();

        const result = await getUserProfile(

            fixture.user.id,

            fixture.dependencies

        );

        assert.equal(
            Object.hasOwn(result, "passwordHash"),
            false
        );
    });

    it("rejects nonexistent accounts", async () => {

        const fixture = createMockDependencies();

        await assert.rejects(

            getUserProfile(

                "unknown-user",

                fixture.dependencies

            ),

            { statusCode: 401 }

        );
    });

    it("rejects inactive accounts", async () => {

        const fixture = createMockDependencies();

        fixture.user.isActive = false;

        await assert.rejects(

            getUserProfile(

                fixture.user.id,

                fixture.dependencies

            ),

            { statusCode: 401 }

        );
    });

    it("updates personal information", async () => {

        const fixture = createMockDependencies();

        const result = await updateUserProfile(

            fixture.user.id,

            {
                firstName: "Updated",
                lastName: "Customer"
            },

            fixture.dependencies

        );

        assert.equal(
            result.firstName,
            "Updated"
        );

        assert.equal(
            fixture.user.firstName,
            "Updated"
        );
    });

    it("preserves the existing account role", async () => {

        const fixture = createMockDependencies();

        const result = await updateUserProfile(

            fixture.user.id,

            {
                firstName: "Updated",
                lastName: "Customer"
            },

            fixture.dependencies

        );

        assert.equal(
            result.role,
            "CUSTOMER"
        );
    });

    it("rejects unauthorized role modifications", async () => {

        const fixture = createMockDependencies();

        await assert.rejects(

            updateUserProfile(

                fixture.user.id,

                {
                    firstName: "Test",
                    lastName: "Customer",
                    role: "ADMIN"
                },

                fixture.dependencies

            )

        );

        assert.equal(
            fixture.operations.length,
            0
        );
    });

    it("rejects updates to inactive accounts", async () => {

        const fixture = createMockDependencies();

        fixture.user.isActive = false;

        await assert.rejects(

            updateUserProfile(

                fixture.user.id,

                {
                    firstName: "Updated",
                    lastName: "Customer"
                },

                fixture.dependencies

            ),

            { statusCode: 401 }

        );
    });

    it("excludes password hashes after profile updates", async () => {

        const fixture = createMockDependencies();

        const result = await updateUserProfile(

            fixture.user.id,

            {
                firstName: "Updated",
                lastName: "Customer"
            },

            fixture.dependencies

        );

        assert.equal(
            Object.hasOwn(result, "passwordHash"),
            false
        );
    });

});
