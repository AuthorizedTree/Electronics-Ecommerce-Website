import "dotenv/config";

import {
    describe,
    it
} from "node:test";

import assert from "node:assert/strict";

import {
    refreshSession,
    revokeSession
} from "../../services/sessionLifecycleService.js";

import {
    generateRefreshToken,
    hashRefreshToken
} from "../../utils/tokens.js";

import {
    getAuthConfig
} from "../../config/auth.js";

function createMockDependencies() {

    const refreshToken = generateRefreshToken();

    const session = {
        id: "10000000-0000-4000-8000-000000000001",
        userId: "20000000-0000-4000-8000-000000000001",
        refreshTokenHash:
            hashRefreshToken(refreshToken),

        expiresAt:
            new Date(Date.now() + 3600000),

        revokedAt: null,

        user: {
            isActive: true
        }
    };

    const updates = [];

    const db = {
        session: {

            findUnique: async ({ where }) => {

                return where.refreshTokenHash ===
                    session.refreshTokenHash
                    ? { ...session }
                    : null;
            },

            updateMany: async operation => {

                updates.push(operation);

                if (
                    operation.where.refreshTokenHash &&
                    operation.where.refreshTokenHash !==
                    session.refreshTokenHash
                ) {
                    return { count: 0 };
                }

                if (session.revokedAt) {
                    return { count: 0 };
                }

                Object.assign(
                    session,
                    operation.data
                );

                return { count: 1 };
            }
        }
    };

    return {
        refreshToken,
        session,
        updates,
        dependencies: {
            db,
            config: getAuthConfig()
        }
    };
}

describe("Session Lifecycle Service", () => {

    it("refreshes a valid session", async () => {

        const fixture = createMockDependencies();

        const result = await refreshSession(
            fixture.refreshToken,
            fixture.dependencies
        );

        assert.ok(result.accessToken);
        assert.ok(result.refreshToken);

        assert.equal(
            result.session.id,
            fixture.session.id
        );
    });

    it("rotates the refresh token", async () => {

        const fixture = createMockDependencies();

        const result = await refreshSession(
            fixture.refreshToken,
            fixture.dependencies
        );

        assert.notEqual(
            result.refreshToken,
            fixture.refreshToken
        );

        assert.equal(
            fixture.session.refreshTokenHash,
            hashRefreshToken(result.refreshToken)
        );
    });

    it("does not extend session expiration", async () => {

        const fixture = createMockDependencies();

        const originalExpiration =
            fixture.session.expiresAt.getTime();

        const result = await refreshSession(
            fixture.refreshToken,
            fixture.dependencies
        );

        assert.equal(
            result.session.expiresAt.getTime(),
            originalExpiration
        );

        assert.equal(
            Object.hasOwn(
                fixture.updates[0].data,
                "expiresAt"
            ),
            false
        );
    });

    it("rejects missing refresh tokens", async () => {

        const fixture = createMockDependencies();

        await assert.rejects(
            refreshSession(
                undefined,
                fixture.dependencies
            ),
            { statusCode: 401 }
        );
    });

    it("rejects unknown refresh tokens", async () => {

        const fixture = createMockDependencies();

        await assert.rejects(
            refreshSession(
                generateRefreshToken(),
                fixture.dependencies
            ),
            { statusCode: 401 }
        );
    });

    it("rejects expired sessions", async () => {

        const fixture = createMockDependencies();

        fixture.session.expiresAt =
            new Date(Date.now() - 1000);

        await assert.rejects(
            refreshSession(
                fixture.refreshToken,
                fixture.dependencies
            ),
            { statusCode: 401 }
        );
    });

    it("rejects revoked sessions", async () => {

        const fixture = createMockDependencies();

        fixture.session.revokedAt = new Date();

        await assert.rejects(
            refreshSession(
                fixture.refreshToken,
                fixture.dependencies
            ),
            { statusCode: 401 }
        );
    });

    it("rejects inactive accounts", async () => {

        const fixture = createMockDependencies();

        fixture.session.user.isActive = false;

        await assert.rejects(
            refreshSession(
                fixture.refreshToken,
                fixture.dependencies
            ),
            { statusCode: 401 }
        );
    });

    it("rejects a previously rotated token", async () => {

        const fixture = createMockDependencies();

        await refreshSession(
            fixture.refreshToken,
            fixture.dependencies
        );

        await assert.rejects(
            refreshSession(
                fixture.refreshToken,
                fixture.dependencies
            ),
            { statusCode: 401 }
        );
    });

    it("rejects a failed atomic rotation", async () => {

        const fixture = createMockDependencies();

        fixture.dependencies.db.session.updateMany =
            async () => ({ count: 0 });

        await assert.rejects(
            refreshSession(
                fixture.refreshToken,
                fixture.dependencies
            ),
            { statusCode: 401 }
        );
    });

    it("revokes a session using its refresh token", async () => {

        const fixture = createMockDependencies();

        await revokeSession(
            {
                refreshToken: fixture.refreshToken
            },
            fixture.dependencies
        );

        assert.ok(
            fixture.session.revokedAt instanceof Date
        );
    });

    it("prevents refresh after logout", async () => {

        const fixture = createMockDependencies();

        await revokeSession(
            {
                refreshToken: fixture.refreshToken
            },
            fixture.dependencies
        );

        await assert.rejects(
            refreshSession(
                fixture.refreshToken,
                fixture.dependencies
            ),
            { statusCode: 401 }
        );
    });

    it("allows repeated logout requests", async () => {

        const fixture = createMockDependencies();

        await revokeSession(
            {
                refreshToken: fixture.refreshToken
            },
            fixture.dependencies
        );

        await revokeSession(
            {
                refreshToken: fixture.refreshToken
            },
            fixture.dependencies
        );

        assert.ok(fixture.session.revokedAt);
    });

    it("allows logout without authentication cookies", async () => {

        const fixture = createMockDependencies();

        await revokeSession(
            {},
            fixture.dependencies
        );

        assert.equal(fixture.updates.length, 0);
    });
});
