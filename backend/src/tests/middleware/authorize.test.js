
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
    authorize
} from "../../middleware/authorize.js";

import {
    ROLES,
    isValidRole
} from "../../config/roles.js";

function createContext(role = ROLES.CUSTOMER) {

    const req = {
        user: {
            id: "test-user-id",
            role,
            isActive: true
        },

        auth: {
            userId: "test-user-id",
            sessionId: "test-session-id"
        }
    };

    const res = {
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

    const nextCalls = [];

    const next = (error) => {
        nextCalls.push(error);
    };

    return {
        req,
        res,
        next,
        nextCalls
    };
}

function execute(context, ...roles) {

    const middleware = authorize(...roles);

    middleware(
        context.req,
        context.res,
        context.next
    );

    return context;
}

function assertForbidden(context) {

    assert.equal(
        context.res.statusCode,
        403
    );

    assert.deepEqual(
        context.res.body,
        {
            success: false,
            message: "Access denied."
        }
    );

    assert.equal(
        context.nextCalls.length,
        0
    );
}

describe("Role Configuration", () => {

    it("recognizes all supported roles", () => {

        for (const role of Object.values(ROLES)) {
            assert.equal(
                isValidRole(role),
                true
            );
        }
    });

    it("rejects unknown roles", () => {

        assert.equal(
            isValidRole("SUPERADMIN"),
            false
        );
    });

    it("rejects incorrectly capitalized roles", () => {

        assert.equal(
            isValidRole("admin"),
            false
        );
    });

    it("prevents role constants from being modified", () => {

        assert.equal(
            Object.isFrozen(ROLES),
            true
        );
    });
});

describe("Authorization Middleware", () => {

    it("allows customers to access customer resources", () => {

        const context = execute(
            createContext(ROLES.CUSTOMER),
            ROLES.CUSTOMER
        );

        assert.equal(
            context.nextCalls.length,
            1
        );
    });

    it("rejects customers from seller resources", () => {

        const context = execute(
            createContext(ROLES.CUSTOMER),
            ROLES.SELLER,
            ROLES.ADMIN
        );

        assertForbidden(context);
    });

    it("rejects customers from administrator resources", () => {

        const context = execute(
            createContext(ROLES.CUSTOMER),
            ROLES.ADMIN
        );

        assertForbidden(context);
    });

    it("allows sellers to access seller resources", () => {

        const context = execute(
            createContext(ROLES.SELLER),
            ROLES.SELLER,
            ROLES.ADMIN
        );

        assert.equal(
            context.nextCalls.length,
            1
        );
    });

    it("rejects sellers from administrator resources", () => {

        const context = execute(
            createContext(ROLES.SELLER),
            ROLES.ADMIN
        );

        assertForbidden(context);
    });

    it("allows administrators to access admin resources", () => {

        const context = execute(
            createContext(ROLES.ADMIN),
            ROLES.ADMIN
        );

        assert.equal(
            context.nextCalls.length,
            1
        );
    });

    it("allows administrators to access shared seller resources", () => {

        const context = execute(
            createContext(ROLES.ADMIN),
            ROLES.SELLER,
            ROLES.ADMIN
        );

        assert.equal(
            context.nextCalls.length,
            1
        );
    });

    it("does not implicitly grant administrator access", () => {

        const context = execute(
            createContext(ROLES.ADMIN),
            ROLES.CUSTOMER
        );

        assertForbidden(context);
    });

    it("rejects unauthenticated requests", () => {

        const context = createContext();

        delete context.req.user;

        execute(
            context,
            ROLES.CUSTOMER
        );

        assert.equal(
            context.res.statusCode,
            401
        );

        assert.equal(
            context.nextCalls.length,
            0
        );
    });

    it("rejects missing authentication metadata", () => {

        const context = createContext();

        delete context.req.auth;

        execute(
            context,
            ROLES.CUSTOMER
        );

        assert.equal(
            context.res.statusCode,
            401
        );
    });

    it("rejects mismatched authenticated user IDs", () => {

        const context = createContext();

        context.req.auth.userId =
            "different-user-id";

        execute(
            context,
            ROLES.CUSTOMER
        );

        assert.equal(
            context.res.statusCode,
            401
        );
    });

    it("rejects inactive accounts", () => {

        const context = createContext();

        context.req.user.isActive = false;

        execute(
            context,
            ROLES.CUSTOMER
        );

        assert.equal(
            context.res.statusCode,
            401
        );
    });

    it("rejects unknown user roles", () => {

        const context = execute(
            createContext("SUPERADMIN"),
            ROLES.ADMIN
        );

        assertForbidden(context);
    });

    it("rejects incorrectly capitalized user roles", () => {

        const context = execute(
            createContext("admin"),
            ROLES.ADMIN
        );

        assertForbidden(context);
    });

    it("ignores role properties supplied in request bodies", () => {

        const context = createContext(
            ROLES.CUSTOMER
        );

        context.req.body = {
            role: ROLES.ADMIN
        };

        execute(
            context,
            ROLES.ADMIN
        );

        assertForbidden(context);
    });

    it("ignores role properties supplied in query parameters", () => {

        const context = createContext(
            ROLES.CUSTOMER
        );

        context.req.query = {
            role: ROLES.ADMIN
        };

        execute(
            context,
            ROLES.ADMIN
        );

        assertForbidden(context);
    });

    it("rejects empty authorization configurations", () => {

        assert.throws(
            () => authorize(),
            /At least one authorized role/
        );
    });

    it("rejects invalid authorization configurations", () => {

        assert.throws(
            () => authorize("SUPERADMIN"),
            /Invalid authorization role/
        );
    });

    it("prevents caching protected responses", () => {

        const context = execute(
            createContext(ROLES.ADMIN),
            ROLES.ADMIN
        );

        assert.equal(
            context.res.headers["Cache-Control"],
            "no-store"
        );
    });
});
