
import {
    describe,
    it,
    before,
    after
} from "node:test";

import assert from "node:assert/strict";
import express from "express";

import {
    createAccessRouter
} from "../../routes/accessRoutes.js";

let server;
let baseUrl;

function mockAuthenticate(req, res, next) {

    // This header-based authentication is ONLY
    // used inside this isolated test application.
    const role = req.get("X-Test-Role");

    if (!role) {

        return res.status(401).json({
            success: false,
            message: "Authentication required."
        });
    }

    req.user = {
        id: "test-user-id",
        role,
        isActive: true
    };

    req.auth = {
        userId: "test-user-id",
        sessionId: "test-session-id"
    };

    return next();
}

async function requestAccess(resource, role) {

    const headers = {};

    if (role) {
        headers["X-Test-Role"] = role;
    }

    return fetch(
        `${baseUrl}/api/access/${resource}`,
        { headers }
    );
}

describe("Role-Protected API Routes", () => {

    before(async () => {

        const app = express();

        app.use(
            "/api/access",
            createAccessRouter({
                authenticateRequest:
                    mockAuthenticate
            })
        );

        await new Promise((resolve, reject) => {

            server = app.listen(
                0,
                "127.0.0.1",
                resolve
            );

            server.once("error", reject);
        });

        const address = server.address();

        baseUrl =
            `http://127.0.0.1:${address.port}`;
    });

    after(async () => {

        if (!server) {
            return;
        }

        await new Promise((resolve, reject) => {
            server.close((error) => {
                if (error) {
                    reject(error);
                } else {
                    resolve();
                }
            });
        });
    });

    const cases = [
        ["customer", undefined, 401],
        ["seller", undefined, 401],
        ["admin", undefined, 401],

        ["customer", "CUSTOMER", 200],
        ["seller", "CUSTOMER", 403],
        ["admin", "CUSTOMER", 403],

        ["customer", "SELLER", 200],
        ["seller", "SELLER", 200],
        ["admin", "SELLER", 403],

        ["customer", "ADMIN", 200],
        ["seller", "ADMIN", 200],
        ["admin", "ADMIN", 200]
    ];

    for (const [
        resource,
        role,
        expectedStatus
    ] of cases) {

        it(
            `${role ?? "Unauthenticated"} accessing ${resource} returns ${expectedStatus}`,

            async () => {

                const response =
                    await requestAccess(
                        resource,
                        role
                    );

                const body =
                    await response.json();

                assert.equal(
                    response.status,
                    expectedStatus
                );

                assert.equal(
                    body.success,
                    expectedStatus === 200
                );

                if (expectedStatus === 200) {

                    assert.equal(
                        body.data.role,
                        role
                    );

                    assert.equal(
                        body.data.resource,
                        resource.toUpperCase()
                    );
                }
            }
        );
    }

    it("rejects an unrecognized role", async () => {

        const response = await requestAccess(
            "admin",
            "SUPERADMIN"
        );

        assert.equal(
            response.status,
            403
        );
    });
});
