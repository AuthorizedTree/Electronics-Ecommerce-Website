
import {
    describe,
    it
} from "node:test";

import assert from "node:assert/strict";

import {
    loginWithSession
} from "../../services/authService.js";

import {
    getAuthConfig
} from "../../config/auth.js";

const USER_ID =
    "10000000-0000-4000-8000-000000000001";

const SESSION_ID =
    "20000000-0000-4000-8000-000000000001";

const ORIGINAL_HASH =
    "original-password-hash";

const UPDATED_HASH =
    "updated-password-hash";

const credentials = {

    email: "customer@example.com",

    password: "ExamplePassword123!"

};

const config = getAuthConfig({

    JWT_ACCESS_SECRET: "ab".repeat(64),

    NODE_ENV: "test"

});


function createFixture() {

    const user = {

        id: USER_ID,

        firstName: "Test",

        lastName: "Customer",

        email: credentials.email,

        role: "CUSTOMER",

        isActive: true,

        emailVerified: false,

        passwordHash: ORIGINAL_HASH,

        createdAt: new Date(),

        updatedAt: new Date()

    };

    const events = [];

    const sessions = [];

    const state = {

        userExists: true,

        insideTransaction: false

    };

    const transaction = {

        $queryRaw: async (strings, ...values) => {

            events.push("lock-user");

            assert.equal(
                state.insideTransaction,
                true
            );

            assert.match(
                strings.join("?"),
                /FOR UPDATE/i
            );

            assert.equal(
                values[0],
                USER_ID
            );

            if (!state.userExists) {
                return [];
            }

            return [{

                id: user.id,

                passwordHash: user.passwordHash,

                isActive: user.isActive

            }];
        },

        user: {

            updateMany: async ({ where, data }) => {

                events.push("upgrade-hash");

                if (
                    !state.userExists ||
                    where.id !== user.id ||
                    where.passwordHash !== user.passwordHash ||
                    !user.isActive
                ) {

                    return { count: 0 };
                }

                Object.assign(user, data);

                return { count: 1 };
            },

            findUnique: async ({ select }) => {

                events.push("retrieve-public-user");

                if (!state.userExists) {
                    return null;
                }

                return Object.fromEntries(

                    Object.keys(select)

                        .filter(key => select[key])

                        .map(key => [key, user[key]])

                );
            }

        }

    };

    const db = {

        user: {

            findUnique: async () => {

                events.push("retrieve-credentials");

                return state.userExists
                    ? { ...user }
                    : null;
            }

        },

        $transaction: async (callback, options) => {

            assert.equal(
                options.isolationLevel,
                "ReadCommitted"
            );

            events.push("begin-transaction");

            state.insideTransaction = true;

            const userSnapshot = { ...user };

            const sessionSnapshot = [
                ...sessions
            ];

            try {

                const result =
                    await callback(transaction);

                events.push("commit-transaction");

                return result;

            } catch (error) {

                Object.assign(
                    user,
                    userSnapshot
                );

                sessions.splice(

                    0,

                    sessions.length,

                    ...sessionSnapshot

                );

                events.push("rollback-transaction");

                throw error;

            } finally {

                state.insideTransaction = false;
            }
        }

    };

    const dependencies = {

        db,

        config,

        verify: async (password, passwordHash) => {

            events.push("verify-password");

            assert.equal(
                state.insideTransaction,
                false
            );

            return (
                password === credentials.password &&
                passwordHash === ORIGINAL_HASH
            );
        },

        hash: async () => {

            events.push("hash-password");

            assert.equal(
                state.insideTransaction,
                false
            );

            return UPDATED_HASH;
        },

        needsRehash: () => false,

        getDummyHash: async () =>
            "dummy-password-hash",

        createAuthenticatedSession:
            async (userId, options) => {

                events.push("create-session");

                assert.equal(
                    options.db,
                    transaction
                );

                assert.equal(
                    options.config,
                    config
                );

                assert.equal(
                    state.insideTransaction,
                    true
                );

                const session = {

                    id: SESSION_ID,

                    userId,

                    expiresAt:
                        new Date(Date.now() + 3600000)

                };

                sessions.push(session);

                return {

                    session,

                    accessToken:
                        "mock-access-token",

                    refreshToken:
                        "mock-refresh-token"

                };
            }

    };

    return {

        user,

        state,

        events,

        sessions,

        db,

        transaction,

        dependencies

    };
}

describe("Transactional Login Security", () => {

    it("authenticates valid credentials and creates a session", async () => {

        const fixture = createFixture();

        const result = await loginWithSession(

            credentials,

            fixture.dependencies

        );

        assert.equal(
            result.user.id,
            USER_ID
        );

        assert.equal(
            result.session.id,
            SESSION_ID
        );

        assert.equal(
            fixture.sessions.length,
            1
        );
    });


    it("verifies passwords before acquiring a database lock", async () => {

        const fixture = createFixture();

        await loginWithSession(

            credentials,

            fixture.dependencies

        );

        assert.ok(

            fixture.events.indexOf("verify-password") <

            fixture.events.indexOf("begin-transaction")

        );
    });


    it("locks the user before creating a session", async () => {

        const fixture = createFixture();

        await loginWithSession(

            credentials,

            fixture.dependencies

        );

        assert.ok(

            fixture.events.indexOf("lock-user") <

            fixture.events.indexOf("create-session")

        );
    });


    it("commits after session creation", async () => {

        const fixture = createFixture();

        await loginWithSession(

            credentials,

            fixture.dependencies

        );

        assert.equal(

            fixture.events.at(-1),

            "commit-transaction"

        );
    });


    it("rejects an incorrect password without creating a transaction", async () => {

        const fixture = createFixture();

        await assert.rejects(

            loginWithSession(

                {

                    ...credentials,

                    password: "incorrect-password"

                },

                fixture.dependencies

            ),

            { statusCode: 401 }

        );

        assert.equal(
            fixture.sessions.length,
            0
        );

        assert.equal(

            fixture.events.includes(
                "begin-transaction"
            ),

            false

        );
    });


    it("rejects unknown accounts", async () => {

        const fixture = createFixture();

        fixture.state.userExists = false;

        await assert.rejects(

            loginWithSession(

                credentials,

                fixture.dependencies

            ),

            { statusCode: 401 }

        );

        assert.equal(
            fixture.sessions.length,
            0
        );
    });


    it("rejects credentials changed after password verification", async () => {

        const fixture = createFixture();

        const originalVerify =
            fixture.dependencies.verify;

        fixture.dependencies.verify =
            async (...args) => {

                const result =
                    await originalVerify(...args);

                // Simulate a password change occurring
                // after the original hash was retrieved.
                fixture.user.passwordHash =
                    UPDATED_HASH;

                return result;
            };

        await assert.rejects(

            loginWithSession(

                credentials,

                fixture.dependencies

            ),

            { statusCode: 401 }

        );

        assert.equal(
            fixture.sessions.length,
            0
        );

        assert.equal(
            fixture.user.passwordHash,
            UPDATED_HASH
        );
    });


    it("rejects accounts disabled after password verification", async () => {

        const fixture = createFixture();

        const originalVerify =
            fixture.dependencies.verify;

        fixture.dependencies.verify =
            async (...args) => {

                const result =
                    await originalVerify(...args);

                fixture.user.isActive = false;

                return result;
            };

        await assert.rejects(

            loginWithSession(

                credentials,

                fixture.dependencies

            ),

            { statusCode: 401 }

        );

        assert.equal(
            fixture.sessions.length,
            0
        );
    });


    it("rejects accounts deleted after password verification", async () => {

        const fixture = createFixture();

        const originalVerify =
            fixture.dependencies.verify;

        fixture.dependencies.verify =
            async (...args) => {

                const result =
                    await originalVerify(...args);

                fixture.state.userExists = false;

                return result;
            };

        await assert.rejects(

            loginWithSession(

                credentials,

                fixture.dependencies

            ),

            { statusCode: 401 }

        );

        assert.equal(
            fixture.sessions.length,
            0
        );
    });


    it("upgrades password hashes inside the transaction", async () => {

        const fixture = createFixture();

        fixture.dependencies.needsRehash =
            () => true;

        await loginWithSession(

            credentials,

            fixture.dependencies

        );

        assert.equal(

            fixture.user.passwordHash,

            UPDATED_HASH

        );

        assert.ok(

            fixture.events.indexOf("hash-password") <

            fixture.events.indexOf("begin-transaction")

        );

        assert.ok(

            fixture.events.indexOf("lock-user") <

            fixture.events.indexOf("upgrade-hash")

        );

        assert.ok(

            fixture.events.indexOf("upgrade-hash") <

            fixture.events.indexOf("create-session")

        );
    });


    it("does not overwrite concurrently changed password hashes", async () => {

        const fixture = createFixture();

        fixture.dependencies.needsRehash =
            () => true;

        fixture.dependencies.hash =
            async () => {

                fixture.user.passwordHash =
                    "concurrently-changed-password";

                return UPDATED_HASH;
            };

        await assert.rejects(

            loginWithSession(

                credentials,

                fixture.dependencies

            ),

            { statusCode: 401 }

        );

        assert.equal(

            fixture.user.passwordHash,

            "concurrently-changed-password"

        );

        assert.equal(
            fixture.sessions.length,
            0
        );
    });


    it("rolls back password upgrades when session creation fails", async () => {

        const fixture = createFixture();

        fixture.dependencies.needsRehash =
            () => true;

        fixture.dependencies.createAuthenticatedSession =
            async () => {

                throw new Error(
                    "Session creation failed."
                );
            };

        await assert.rejects(

            loginWithSession(

                credentials,

                fixture.dependencies

            ),

            /Session creation failed/

        );

        assert.equal(

            fixture.user.passwordHash,

            ORIGINAL_HASH

        );

        assert.equal(
            fixture.sessions.length,
            0
        );

        assert.equal(

            fixture.events.at(-1),

            "rollback-transaction"

        );
    });


    it("does not expose password hashes in the returned user", async () => {

        const fixture = createFixture();

        const result = await loginWithSession(

            credentials,

            fixture.dependencies

        );

        assert.equal(

            Object.hasOwn(
                result.user,
                "passwordHash"
            ),

            false

        );

        assert.equal(

            Object.hasOwn(
                result.user,
                "password"
            ),

            false

        );

        assert.equal(

            Object.hasOwn(
                result,
                "upgradedHash"
            ),

            false

        );
    });

});
