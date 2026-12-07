
import {
    describe,
    it
} from "node:test";

import assert from "node:assert/strict";

import {
    once
} from "node:events";

import express from "express";

import cors from "cors";

import {
    getCsrfConfig
} from "../../config/csrf.js";

import {
    createCsrfProtection
} from "../../middleware/csrfProtection.js";


const TRUSTED_ORIGIN =
    "http://localhost:5173";

const VALID_HEADERS = {

    Origin: TRUSTED_ORIGIN,

    "X-CSRF-Protection": "1"

};


// Start an isolated HTTP test server.
async function withTestServer(operation) {

    const app = express();

    const config = getCsrfConfig({

        NODE_ENV: "test",

        FRONTEND_URL: TRUSTED_ORIGIN

    });

    let controllerCalls = 0;

    app.use(cors({

        origin: config.trustedOrigin,

        credentials: true,

        allowedHeaders: [
            "Content-Type",
            config.headerName
        ]

    }));

    app.use(
        "/api",
        createCsrfProtection({ config })
    );

    app.use(express.json());

    // Simulated API endpoint.
    // Records whether a request reaches its controller.
    app.all("/api/test", (req, res) => {

        controllerCalls += 1;

        return res.status(200).json({
            success: true
        });
    });

    const server = app.listen(
        0,
        "127.0.0.1"
    );

    try {

        await once(server, "listening");

        const { port } =
            server.address();

        await operation({

            url:
                `http://127.0.0.1:${port}/api/test`,

            getControllerCalls:
                () => controllerCalls

        });

    } finally {

        await new Promise(resolve => {

            server.close(resolve);

            server.closeAllConnections();

        });
    }
}


describe("CSRF Protection Middleware", () => {

    for (const method of [
        "POST",
        "PUT",
        "PATCH",
        "DELETE"
    ]) {

        it(`allows valid ${method} requests`, async () => {

            await withTestServer(async ({ url }) => {

                const response = await fetch(url, {

                    method,

                    headers: VALID_HEADERS

                });

                assert.equal(
                    response.status,
                    200
                );
            });
        });


        it(`rejects ${method} without a CSRF header`, async () => {

            await withTestServer(async ({ url }) => {

                const response = await fetch(url, {

                    method,

                    headers: {

                        Origin: TRUSTED_ORIGIN

                    }

                });

                assert.equal(
                    response.status,
                    403
                );
            });
        });
    }


    it("rejects missing origins", async () => {

        await withTestServer(async ({ url }) => {

            const response = await fetch(url, {

                method: "POST",

                headers: {

                    "X-CSRF-Protection": "1"

                }

            });

            assert.equal(
                response.status,
                403
            );
        });
    });


    it("rejects null origins", async () => {

        await withTestServer(async ({ url }) => {

            const response = await fetch(url, {

                method: "POST",

                headers: {

                    Origin: "null",

                    "X-CSRF-Protection": "1"

                }

            });

            assert.equal(
                response.status,
                403
            );
        });
    });


    it("rejects untrusted origins with valid headers", async () => {

        await withTestServer(async ({ url }) => {

            const response = await fetch(url, {

                method: "POST",

                headers: {

                    Origin:
                        "https://untrusted.example.com",

                    "X-CSRF-Protection": "1"

                }

            });

            assert.equal(
                response.status,
                403
            );
        });
    });


    it("rejects deceptively similar origins", async () => {

        await withTestServer(async ({ url }) => {

            const response = await fetch(url, {

                method: "POST",

                headers: {

                    Origin:
                        "http://localhost:5174",

                    "X-CSRF-Protection": "1"

                }

            });

            assert.equal(
                response.status,
                403
            );
        });
    });


    it("rejects incorrect custom header values", async () => {

        await withTestServer(async ({ url }) => {

            const response = await fetch(url, {

                method: "POST",

                headers: {

                    Origin: TRUSTED_ORIGIN,

                    "X-CSRF-Protection": "incorrect"

                }

            });

            assert.equal(
                response.status,
                403
            );
        });
    });


    it("rejects multiple custom header values", async () => {

        await withTestServer(async ({ url }) => {

            const response = await fetch(url, {

                method: "POST",

                headers: {

                    Origin: TRUSTED_ORIGIN,

                    "X-CSRF-Protection": "1, 1"

                }

            });

            assert.equal(
                response.status,
                403
            );
        });
    });


    it("allows GET without CSRF headers", async () => {

        await withTestServer(async ({ url }) => {

            const response =
                await fetch(url);

            assert.equal(
                response.status,
                200
            );
        });
    });


    it("allows HEAD without CSRF headers", async () => {

        await withTestServer(async ({ url }) => {

            const response = await fetch(url, {

                method: "HEAD"

            });

            assert.equal(
                response.status,
                200
            );
        });
    });


    it("allows legitimate CORS preflight requests", async () => {

        await withTestServer(async ({ url }) => {

            const response = await fetch(url, {

                method: "OPTIONS",

                headers: {

                    Origin: TRUSTED_ORIGIN,

                    "Access-Control-Request-Method":
                        "POST",

                    "Access-Control-Request-Headers":
                        "x-csrf-protection,content-type"

                }

            });

            assert.equal(
                response.status,
                204
            );

            assert.equal(

                response.headers.get(
                    "access-control-allow-origin"
                ),

                TRUSTED_ORIGIN

            );

            assert.match(

                response.headers.get(
                    "access-control-allow-headers"
                ),

                /x-csrf-protection/i

            );
        });
    });


    it("prevents rejected requests from reaching controllers", async () => {

        await withTestServer(async ({

            url,

            getControllerCalls

        }) => {

            await fetch(url, {

                method: "POST"

            });

            assert.equal(
                getControllerCalls(),
                0
            );

            await fetch(url, {

                method: "POST",

                headers: VALID_HEADERS

            });

            assert.equal(
                getControllerCalls(),
                1
            );
        });
    });


    it("rejects unsupported request methods", async () => {

        await withTestServer(async ({ url }) => {

            const response = await fetch(url, {

                method: "PROPFIND",

                headers: VALID_HEADERS

            });

            assert.equal(
                response.status,
                405
            );
        });
    });


    it("rejects requests before parsing malformed JSON", async () => {

        await withTestServer(async ({ url }) => {

            const response = await fetch(url, {

                method: "POST",

                headers: {

                    Origin: TRUSTED_ORIGIN,

                    "Content-Type":
                        "application/json"

                },

                body: "{invalid JSON"

            });

            assert.equal(
                response.status,
                403
            );
        });
    });


    it("prevents caching of rejected requests", async () => {

        await withTestServer(async ({ url }) => {

            const response = await fetch(url, {

                method: "POST"

            });

            assert.equal(

                response.headers.get(
                    "cache-control"
                ),

                "no-store"

            );
        });
    });


    it("returns a generic security error", async () => {

        await withTestServer(async ({ url }) => {

            const response = await fetch(url, {

                method: "POST"

            });

            assert.equal(
                response.status,
                403
            );

            assert.deepEqual(

                await response.json(),

                {

                    success: false,

                    message:
                        "Request security validation failed."

                }

            );
        });
    });


    it("preserves legitimate credentialed CORS requests", async () => {

        await withTestServer(async ({ url }) => {

            const response = await fetch(url, {

                method: "POST",

                headers: VALID_HEADERS

            });

            assert.equal(
                response.status,
                200
            );

            assert.equal(

                response.headers.get(
                    "access-control-allow-credentials"
                ),

                "true"

            );
        });
    });

});
