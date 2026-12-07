
import "dotenv/config";

import {
    describe,
    it
} from "node:test";

import assert from "node:assert/strict";

import {
    changeUserPassword,
    getUserSessions,
    revokeUserSession,
    revokeOtherSessions
} from "../../services/userService.js";

const USER_ID =
    "10000000-0000-4000-8000-000000000001";

const CURRENT_SESSION_ID =
    "20000000-0000-4000-8000-000000000001";

const OTHER_SESSION_ID =
    "20000000-0000-4000-8000-000000000002";

const validPasswords = {
    currentPassword: "ExamplePassword123!",
    newPassword: "NewExamplePassword456!"
};

function createMockDependencies() {

    const user = {
        id: USER_ID,
        passwordHash: "original-password-hash",
        isActive: true
    };

    const operations = [];

    const sessions = [

        {
            id: CURRENT_SESSION_ID,
            createdAt: new Date(),
            updatedAt: new Date(),
            expiresAt: new Date(Date.now() + 3600000)
        },

        {
            id: OTHER_SESSION_ID,
            createdAt: new Date(),
            updatedAt: new Date(),
            expiresAt: new Date(Date.now() + 3600000)
        }

    ];

    const db = {

        user: {

            findUnique: async () => ({ ...user }),

            updateMany: async operation => {

                operations.push({
                    type: "password-update",
                    ...operation
                });

                return { count: 1 };
            }

        },

        session: {

            findMany: async operation => {

                operations.push({
                    type: "session-list",
                    ...operation
                });

                return sessions;
            },

            updateMany: async operation => {

                operations.push({
                    type: "session-revocation",
                    ...operation
                });

                return { count: 1 };
            }

        }

    };

    db.$transaction = async callback =>
        callback(db);

    return {

        user,
        operations,
        sessions,

        dependencies: {

            db,

            hash: async () =>
                "new-password-hash",

            verify: async password =>
                password ===
                validPasswords.currentPassword

        }

    };
}

// ======================================
// Password Change Tests
// ======================================

describe("Password Change Service", () => {

    it("changes a valid password", async () => {

        const fixture = createMockDependencies();

        const result = await changeUserPassword(
            USER_ID,
            validPasswords,
            fixture.dependencies
        );

        assert.equal(
            result.passwordChanged,
            true
        );
    });

    it("stores the new password hash", async () => {

        const fixture = createMockDependencies();

        await changeUserPassword(
            USER_ID,
            validPasswords,
            fixture.dependencies
        );

        assert.equal(
            fixture.operations[0].data.passwordHash,
            "new-password-hash"
        );
    });

    it("rejects an incorrect current password", async () => {

        const fixture = createMockDependencies();

        await assert.rejects(

            changeUserPassword(
                USER_ID,
                {
                    ...validPasswords,
                    currentPassword: "incorrect-password"
                },
                fixture.dependencies
            ),

            { statusCode: 400 }

        );

        assert.equal(
            fixture.operations.length,
            0
        );
    });

    it("rejects inactive accounts", async () => {

        const fixture = createMockDependencies();

        fixture.user.isActive = false;

        await assert.rejects(

            changeUserPassword(
                USER_ID,
                validPasswords,
                fixture.dependencies
            ),

            { statusCode: 401 }

        );
    });

    it("rejects nonexistent accounts", async () => {

        const fixture = createMockDependencies();

        fixture.dependencies.db.user.findUnique =
            async () => null;

        await assert.rejects(

            changeUserPassword(
                USER_ID,
                validPasswords,
                fixture.dependencies
            ),

            { statusCode: 401 }

        );
    });

    it("revokes existing sessions", async () => {

        const fixture = createMockDependencies();

        await changeUserPassword(
            USER_ID,
            validPasswords,
            fixture.dependencies
        );

        const operation =
            fixture.operations[1];

        assert.equal(
            operation.type,
            "session-revocation"
        );

        assert.equal(
            operation.where.userId,
            USER_ID
        );

        assert.ok(
            operation.data.revokedAt instanceof Date
        );
    });

    it("rejects concurrent password changes", async () => {

        const fixture = createMockDependencies();

        fixture.dependencies.db.user.updateMany =
            async () => ({ count: 0 });

        await assert.rejects(

            changeUserPassword(
                USER_ID,
                validPasswords,
                fixture.dependencies
            ),

            { statusCode: 409 }

        );

        assert.equal(
            fixture.operations.length,
            0
        );
    });

    it("does not expose password hashes", async () => {

        const fixture = createMockDependencies();

        const result = await changeUserPassword(
            USER_ID,
            validPasswords,
            fixture.dependencies
        );

        assert.equal(
            Object.hasOwn(result, "passwordHash"),
            false
        );

        assert.deepEqual(result, {
            passwordChanged: true,
            revokedSessions: 1
        });
    });

    it("checks the original hash before updating", async () => {

        const fixture = createMockDependencies();

        await changeUserPassword(
            USER_ID,
            validPasswords,
            fixture.dependencies
        );

        assert.equal(
            fixture.operations[0].where.passwordHash,
            "original-password-hash"
        );
    });

});

// ======================================
// Session Management Tests
// ======================================

describe("User Session Management", () => {

    it("retrieves active sessions", async () => {

        const fixture = createMockDependencies();

        const sessions = await getUserSessions(
            USER_ID,
            CURRENT_SESSION_ID,
            fixture.dependencies
        );

        assert.equal(sessions.length, 2);
    });

    it("identifies the current session", async () => {

        const fixture = createMockDependencies();

        const sessions = await getUserSessions(
            USER_ID,
            CURRENT_SESSION_ID,
            fixture.dependencies
        );

        assert.equal(
            sessions[0].isCurrent,
            true
        );

        assert.equal(
            sessions[1].isCurrent,
            false
        );
    });

    it("restricts session retrieval to the account owner", async () => {

        const fixture = createMockDependencies();

        await getUserSessions(
            USER_ID,
            CURRENT_SESSION_ID,
            fixture.dependencies
        );

        assert.equal(
            fixture.operations[0].where.userId,
            USER_ID
        );
    });

    it("filters revoked and expired sessions", async () => {

        const fixture = createMockDependencies();

        await getUserSessions(
            USER_ID,
            CURRENT_SESSION_ID,
            fixture.dependencies
        );

        const where =
            fixture.operations[0].where;

        assert.equal(
            where.revokedAt,
            null
        );

        assert.ok(
            where.expiresAt.gt instanceof Date
        );
    });

    it("excludes refresh token hashes", async () => {

        const fixture = createMockDependencies();

        await getUserSessions(
            USER_ID,
            CURRENT_SESSION_ID,
            fixture.dependencies
        );

        assert.equal(

            Object.hasOwn(
                fixture.operations[0].select,
                "refreshTokenHash"
            ),

            false

        );
    });

    it("revokes another session", async () => {

        const fixture = createMockDependencies();

        const result = await revokeUserSession(
            USER_ID,
            OTHER_SESSION_ID,
            CURRENT_SESSION_ID,
            fixture.dependencies
        );

        assert.equal(result.revoked, true);

        assert.equal(
            result.sessionId,
            OTHER_SESSION_ID
        );
    });

    it("prevents revocation of the current session", async () => {

        const fixture = createMockDependencies();

        await assert.rejects(

            revokeUserSession(
                USER_ID,
                CURRENT_SESSION_ID,
                CURRENT_SESSION_ID,
                fixture.dependencies
            ),

            { statusCode: 400 }

        );

        assert.equal(
            fixture.operations.length,
            0
        );
    });

    it("restricts revocation to the account owner", async () => {

        const fixture = createMockDependencies();

        await revokeUserSession(
            USER_ID,
            OTHER_SESSION_ID,
            CURRENT_SESSION_ID,
            fixture.dependencies
        );

        assert.equal(
            fixture.operations[0].where.userId,
            USER_ID
        );
    });

    it("rejects nonexistent or inaccessible sessions", async () => {

        const fixture = createMockDependencies();

        fixture.dependencies.db.session.updateMany =
            async () => ({ count: 0 });

        await assert.rejects(

            revokeUserSession(
                USER_ID,
                OTHER_SESSION_ID,
                CURRENT_SESSION_ID,
                fixture.dependencies
            ),

            { statusCode: 404 }

        );
    });

    it("revokes all other sessions", async () => {

        const fixture = createMockDependencies();

        const result = await revokeOtherSessions(
            USER_ID,
            CURRENT_SESSION_ID,
            fixture.dependencies
        );

        assert.equal(
            result.revokedSessions,
            1
        );
    });

    it("preserves the current session", async () => {

        const fixture = createMockDependencies();

        await revokeOtherSessions(
            USER_ID,
            CURRENT_SESSION_ID,
            fixture.dependencies
        );

        assert.deepEqual(

            fixture.operations[0].where.id,

            {
                not: CURRENT_SESSION_ID
            }

        );
    });

    it("rejects invalid session identifiers", async () => {

        const fixture = createMockDependencies();

        await assert.rejects(

            revokeUserSession(
                USER_ID,
                "invalid-session-id",
                CURRENT_SESSION_ID,
                fixture.dependencies
            )

        );

        assert.equal(
            fixture.operations.length,
            0
        );
    });

});
