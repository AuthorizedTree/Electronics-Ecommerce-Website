
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
    randomUUID,
    randomBytes
} from "node:crypto";

import {
    createAuthenticate
} from "../../middleware/authenticate.js";

import {
    generateAccessToken
} from "../../utils/tokens.js";

const userId = randomUUID();
const sessionId = randomUUID();

const config = {
    jwtSecret: randomBytes(64),
    issuer: "electronicshub-api",
    audience: "electronicshub-web",
    accessTokenSeconds: 900
};

const mockUser = {
    id: userId,
    firstName: "Test",
    lastName: "Customer",
    email: "customer@example.com",
    role: "CUSTOMER",
    isActive: true,
    emailVerified: false,
    createdAt: new Date(),
    updatedAt: new Date()
};

function createActiveSession() {

    return {
        id: sessionId,
        userId,

        expiresAt: new Date(
            Date.now() + 60000
        ),

        revokedAt: null,

        user: {
            ...mockUser
        }
    };
}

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

function createTestContext(
    session = createActiveSession()
) {

    const calls = [];
    const nextCalls = [];

    const db = {
        session: {

            async findUnique(options) {

                calls.push(options);

                return session;
            }
        }
    };

    const req = {
        cookies: {
            access_token:
                generateAccessToken(
                    userId,
                    sessionId,
                    config
                )
        }
    };

    const res = createMockResponse();

    const next = (error) => {
        nextCalls.push(error);
    };

    const authenticate =
        createAuthenticate({
            db,
            config
        });

    return {
        req,
        res,
        db,
        next,
        calls,
        nextCalls,
        authenticate
    };
}

async function execute(context) {

    await context.authenticate(
        context.req,
        context.res,
        context.next
    );

    return context;
}

function assertUnauthorized(context) {

    assert.equal(
        context.res.statusCode,
        401
    );

    assert.deepEqual(
        context.res.body,
        {
            success: false,
            message: "Authentication required."
        }
    );

    assert.equal(
        context.nextCalls.length,
        0
    );

    assert.equal(
        context.req.user,
        undefined
    );
}

describe("Authentication Middleware", () => {

    it("authenticates a valid active session", async () => {

        const context =
            await execute(
                createTestContext()
            );

        assert.equal(
            context.nextCalls.length,
            1
        );

        assert.equal(
            context.nextCalls[0],
            undefined
        );

        assert.equal(
            context.req.user.id,
            userId
        );
    });

    it("rejects requests without cookies", async () => {

        const context =
            createTestContext();

        delete context.req.cookies;

        await execute(context);

        assertUnauthorized(context);

        assert.equal(
            context.calls.length,
            0
        );
    });

    it("rejects missing access tokens", async () => {

        const context =
            createTestContext();

        context.req.cookies = {};

        await execute(context);

        assertUnauthorized(context);
    });

    it("rejects malformed access tokens", async () => {

        const context =
            createTestContext();

        context.req.cookies.access_token =
            "invalid-token";

        await execute(context);

        assertUnauthorized(context);

        assert.equal(
            context.calls.length,
            0
        );
    });

    it("rejects expired JWT access tokens", async () => {

        const context =
            createTestContext();

        context.req.cookies.access_token =
            generateAccessToken(
                userId,
                sessionId,
                {
                    ...config,
                    accessTokenSeconds: -1
                }
            );

        await execute(context);

        assertUnauthorized(context);
    });

    it("rejects tokens signed with another secret", async () => {

        const context =
            createTestContext();

        context.req.cookies.access_token =
            generateAccessToken(
                userId,
                sessionId,
                {
                    ...config,
                    jwtSecret: randomBytes(64)
                }
            );

        await execute(context);

        assertUnauthorized(context);
    });

    it("rejects nonexistent database sessions", async () => {

        const context =
            await execute(
                createTestContext(null)
            );

        assertUnauthorized(context);
    });

    it("rejects revoked sessions", async () => {

        const session = {
            ...createActiveSession(),

            revokedAt: new Date()
        };

        const context =
            await execute(
                createTestContext(session)
            );

        assertUnauthorized(context);
    });

    it("rejects expired database sessions", async () => {

        const session = {
            ...createActiveSession(),

            expiresAt: new Date(
                Date.now() - 1000
            )
        };

        const context =
            await execute(
                createTestContext(session)
            );

        assertUnauthorized(context);
    });

    it("rejects session ownership mismatches", async () => {

        const session = {
            ...createActiveSession(),

            userId: randomUUID()
        };

        const context =
            await execute(
                createTestContext(session)
            );

        assertUnauthorized(context);
    });

    it("rejects sessions without an associated user", async () => {

        const session = {
            ...createActiveSession(),

            user: null
        };

        const context =
            await execute(
                createTestContext(session)
            );

        assertUnauthorized(context);
    });

    it("rejects disabled user accounts", async () => {

        const session = {
            ...createActiveSession(),

            user: {
                ...mockUser,
                isActive: false
            }
        };

        const context =
            await execute(
                createTestContext(session)
            );

        assertUnauthorized(context);
    });

    it("retrieves the user's current database role", async () => {

        const session = {
            ...createActiveSession(),

            user: {
                ...mockUser,
                role: "SELLER"
            }
        };

        const context =
            await execute(
                createTestContext(session)
            );

        assert.equal(
            context.req.user.role,
            "SELLER"
        );

        assert.equal(
            context.nextCalls.length,
            1
        );
    });

    it("attaches authenticated session metadata", async () => {

        const context =
            await execute(
                createTestContext()
            );

        assert.deepEqual(
            context.req.auth,
            {
                userId,
                sessionId
            }
        );
    });

    it("looks up the correct database session", async () => {

        const context =
            await execute(
                createTestContext()
            );

        assert.equal(
            context.calls[0].where.id,
            sessionId
        );
    });

    it("does not request sensitive database fields", async () => {

        const context =
            await execute(
                createTestContext()
            );

        const select =
            context.calls[0].select;

        assert.equal(
            Object.hasOwn(
                select,
                "refreshTokenHash"
            ),
            false
        );

        assert.equal(
            Object.hasOwn(
                select.user.select,
                "passwordHash"
            ),
            false
        );

        assert.equal(
            Object.hasOwn(
                context.req.user,
                "passwordHash"
            ),
            false
        );
    });

    it("prevents authentication response caching", async () => {

        const context =
            await execute(
                createTestContext()
            );

        assert.equal(
            context.res.headers["Cache-Control"],
            "no-store"
        );
    });

    it("forwards unexpected database errors", async () => {

        const context =
            createTestContext();

        const error = new Error(
            "Database unavailable"
        );

        context.db.session.findUnique =
            async () => {
                throw error;
            };

        await execute(context);

        assert.equal(
            context.nextCalls.length,
            1
        );

        assert.equal(
            context.nextCalls[0],
            error
        );

        assert.equal(
            context.req.user,
            undefined
        );
    });
});
