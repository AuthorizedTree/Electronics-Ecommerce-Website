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

    const refreshToken =
        generateRefreshToken();

    const session = {

        id: "10000000-0000-4000-8000-000000000001",

        userId:
            "20000000-0000-4000-8000-000000000001",

        refreshTokenHash:
            hashRefreshToken(refreshToken),

        createdAt: new Date(),

        expiresAt:
            new Date(Date.now() + 3600000),

        revokedAt: null,

        user: {
            isActive: true
        }

    };

    const updates = [];

    const tokenHistory = new Map();

    const db = {

        session: {

            findUnique: async ({ where }) => {

                if (
                    where.refreshTokenHash ===
                    session.refreshTokenHash
                ) {
                    return {
                        ...session
                    };
                }

                if (where.id === session.id) {

                    return {
                        ...session
                    };
                }

                return null;
            },

            updateMany: async operation => {

                updates.push(operation);

                const { where, data } = operation;

                if (
                    where.id &&
                    where.id !== session.id
                ) {
                    return { count: 0 };
                }

                if (
                    where.refreshTokenHash &&
                    where.refreshTokenHash !==
                    session.refreshTokenHash
                ) {
                    return { count: 0 };
                }

                if (
                    where.revokedAt === null &&
                    session.revokedAt !== null
                ) {
                    return { count: 0 };
                }

                if (
                    where.expiresAt?.gt &&
                    session.expiresAt <=
                    where.expiresAt.gt
                ) {
                    return { count: 0 };
                }

                if (
                    where.user?.isActive === true &&
                    !session.user.isActive
                ) {
                    return { count: 0 };
                }

                Object.assign(session, data);

                return { count: 1 };
            }

        },

        refreshTokenHistory: {

            findUnique: async ({ where }) => {

                return tokenHistory.get(
                    where.tokenHash
                ) || null;
            },

            create: async ({ data }) => {

                if (
                    tokenHistory.has(data.tokenHash)
                ) {

                    const error =
                        new Error("Duplicate token hash.");

                    error.code = "P2002";

                    throw error;
                }

                tokenHistory.set(

                    data.tokenHash,

                    {
                        ...data
                    }

                );

                return data;
            }

        }

    };

    // Simulate transaction commit and rollback
    db.$transaction = async callback => {

        const sessionSnapshot = {
            ...session
        };

        const historySnapshot =
            new Map(tokenHistory);

        try {

            return await callback(db);

        } catch (error) {

            Object.assign(
                session,
                sessionSnapshot
            );

            tokenHistory.clear();

            for (
                const [key, value]
                of historySnapshot
            ) {

                tokenHistory.set(key, value);
            }

            throw error;
        }
    };

    return {

        refreshToken,

        session,

        updates,

        tokenHistory,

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


describe("Refresh Token Reuse Detection", () => {

    it("records consumed refresh tokens", async () => {

        const fixture =
            createMockDependencies();

        const originalHash =
            hashRefreshToken(
                fixture.refreshToken
            );

        await refreshSession(

            fixture.refreshToken,

            fixture.dependencies

        );

        assert.equal(
            fixture.tokenHistory.size,
            1
        );

        const history =
            fixture.tokenHistory.get(originalHash);

        assert.equal(

            history.sessionId,

            fixture.session.id

        );

        assert.ok(
            history.usedAt instanceof Date
        );
    });


    it("revokes a session when a consumed token is reused", async () => {

        const fixture =
            createMockDependencies();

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

        assert.ok(
            fixture.session.revokedAt instanceof Date
        );
    });


    it("rejects the replacement token after reuse detection", async () => {

        const fixture =
            createMockDependencies();

        const rotated = await refreshSession(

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

        await assert.rejects(

            refreshSession(

                rotated.refreshToken,

                fixture.dependencies

            ),

            { statusCode: 401 }

        );
    });


    it("does not revoke sessions for unknown tokens", async () => {

        const fixture =
            createMockDependencies();

        await assert.rejects(

            refreshSession(

                generateRefreshToken(),

                fixture.dependencies

            ),

            { statusCode: 401 }

        );

        assert.equal(
            fixture.session.revokedAt,
            null
        );
    });


    it("records multiple refresh token generations", async () => {

        const fixture =
            createMockDependencies();

        const first = await refreshSession(

            fixture.refreshToken,

            fixture.dependencies

        );

        await refreshSession(

            first.refreshToken,

            fixture.dependencies

        );

        assert.equal(
            fixture.tokenHistory.size,
            2
        );
    });


    it("detects reuse of an older token generation", async () => {

        const fixture =
            createMockDependencies();

        const first = await refreshSession(

            fixture.refreshToken,

            fixture.dependencies

        );

        await refreshSession(

            first.refreshToken,

            fixture.dependencies

        );

        await assert.rejects(

            refreshSession(

                fixture.refreshToken,

                fixture.dependencies

            ),

            { statusCode: 401 }

        );

        assert.ok(
            fixture.session.revokedAt instanceof Date
        );
    });


    it("stores hashes instead of raw refresh tokens", async () => {

        const fixture =
            createMockDependencies();

        await refreshSession(

            fixture.refreshToken,

            fixture.dependencies

        );

        const [storedHash] =
            fixture.tokenHistory.keys();

        assert.notEqual(

            storedHash,

            fixture.refreshToken

        );

        assert.equal(
            storedHash.length,
            64
        );
    });


    it("rolls back rotation if history creation fails", async () => {

        const fixture =
            createMockDependencies();

        const originalHash =
            fixture.session.refreshTokenHash;

        fixture.dependencies.db
            .refreshTokenHistory.create =
                async () => {

                    throw new Error(
                        "History insertion failed."
                    );
                };

        await assert.rejects(

            refreshSession(

                fixture.refreshToken,

                fixture.dependencies

            ),

            /History insertion failed/

        );

        assert.equal(

            fixture.session.refreshTokenHash,

            originalHash

        );

        assert.equal(
            fixture.tokenHistory.size,
            0
        );
    });


    it("preserves the original session expiration", async () => {

        const fixture =
            createMockDependencies();

        const originalExpiration =
            fixture.session.expiresAt.getTime();

        const first = await refreshSession(

            fixture.refreshToken,

            fixture.dependencies

        );

        const second = await refreshSession(

            first.refreshToken,

            fixture.dependencies

        );

        assert.equal(

            second.session.expiresAt.getTime(),

            originalExpiration

        );
    });


    it("rejects malformed refresh tokens", async () => {

        const fixture =
            createMockDependencies();

        await assert.rejects(

            refreshSession(

                "invalid-token",

                fixture.dependencies

            ),

            { statusCode: 401 }

        );

        assert.equal(
            fixture.tokenHistory.size,
            0
        );
    });


    it("checks history after a competing rotation", async () => {

        const fixture =
            createMockDependencies();

        const originalHash =
            fixture.session.refreshTokenHash;

        const originalUpdate =
            fixture.dependencies.db.session.updateMany;

        fixture.dependencies.db.session.updateMany =
            async operation => {

                if (
                    operation.data.refreshTokenHash
                ) {

                    // Simulate another committed rotation
                    fixture.tokenHistory.set(

                        originalHash,

                        {
                            sessionId: fixture.session.id,
                            tokenHash: originalHash,
                            usedAt: new Date()
                        }

                    );

                    fixture.session.refreshTokenHash =
                        hashRefreshToken(
                            generateRefreshToken()
                        );

                    return { count: 0 };
                }

                return originalUpdate(operation);
            };

        await assert.rejects(

            refreshSession(

                fixture.refreshToken,

                fixture.dependencies

            ),

            { statusCode: 401 }

        );

        assert.ok(
            fixture.session.revokedAt instanceof Date
        );
    });

});

