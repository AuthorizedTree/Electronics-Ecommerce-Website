
import {
    describe,
    it
} from "node:test";

import assert from "node:assert/strict";

import express from "express";

import {
    once
} from "node:events";

import {
    createRateLimiter
} from "../../middleware/rateLimiters.js";

import {
    getAccountRateLimitKey,
    getAccountIpRateLimitKey,
    getAuthenticatedUserRateLimitKey
} from "../../utils/rateLimitKeys.js";


async function withTestServer(
    configure,
    operation
) {

    const app = express();

    app.use(express.json());

    configure(app);

    const server = app.listen(
        0,
        "127.0.0.1"
    );

    try {

        await once(
            server,
            "listening"
        );

        const address =
            server.address();

        const baseUrl =
            `http://127.0.0.1:${address.port}`;

        return await operation(baseUrl);

    } finally {

        await new Promise((resolve, reject) => {

            server.close(error => {

                if (error) {

                    reject(error);

                } else {

                    resolve();
                }
            });

            server.closeAllConnections();
        });
    }
}


async function post(
    baseUrl,
    path,
    body = {}
) {

    const response = await fetch(

        `${baseUrl}${path}`,

        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(body)
        }

    );

    const data = await response.json();

    return {
        response,
        data
    };
}


function createTestLimiter(
    options = {}
) {

    return createRateLimiter(

        {
            windowMs: 60000,

            limit: 2
        },

        options

    );
}


function failedLoginOptions(
    keyGenerator
) {

    return {

        keyGenerator,

        skipSuccessfulRequests: true,

        requestWasSuccessful:
            (req, res) =>
                res.statusCode !== 401

    };
}

describe("HTTP Rate Limiting Enforcement", () => {

    it("allows requests within the configured limit", async () => {

        const limiter = createTestLimiter();

        await withTestServer(

            app => {

                app.post(
                    "/test",

                    limiter,

                    (req, res) => {

                        res.json({
                            success: true
                        });
                    }
                );
            },

            async baseUrl => {

                for (let i = 0; i < 2; i++) {

                    const { response } =
                        await post(baseUrl, "/test");

                    assert.equal(
                        response.status,
                        200
                    );
                }
            }
        );
    });


    it("returns HTTP 429 after exceeding the limit", async () => {

        const limiter = createTestLimiter();

        await withTestServer(

            app => {

                app.post(
                    "/test",

                    limiter,

                    (req, res) => {

                        res.json({
                            success: true
                        });
                    }
                );
            },

            async baseUrl => {

                await post(baseUrl, "/test");

                await post(baseUrl, "/test");

                const {
                    response,
                    data
                } = await post(
                    baseUrl,
                    "/test"
                );

                assert.equal(
                    response.status,
                    429
                );

                assert.deepEqual(data, {

                    success: false,

                    message:
                        "Too many requests. Please try again later."

                });
            }
        );
    });


    it("includes Retry-After and rate limit headers", async () => {

        const limiter = createTestLimiter();

        await withTestServer(

            app => {

                app.post(
                    "/test",

                    limiter,

                    (req, res) =>
                        res.json({ success: true })
                );
            },

            async baseUrl => {

                await post(baseUrl, "/test");

                await post(baseUrl, "/test");

                const { response } =
                    await post(baseUrl, "/test");

                assert.equal(
                    response.status,
                    429
                );

                const retryAfter =
                    response.headers.get(
                        "Retry-After"
                    );

                assert.ok(retryAfter);

                assert.ok(
                    Number(retryAfter) > 0
                );

                assert.ok(
                    response.headers.get(
                        "RateLimit"
                    )
                );

                assert.ok(
                    response.headers.get(
                        "RateLimit-Policy"
                    )
                );
            }
        );
    });


    it("prevents caching rate limited responses", async () => {

        const limiter = createTestLimiter();

        await withTestServer(

            app => {

                app.post(
                    "/test",

                    limiter,

                    (req, res) =>
                        res.json({ success: true })
                );
            },

            async baseUrl => {

                await post(baseUrl, "/test");

                await post(baseUrl, "/test");

                const { response } =
                    await post(baseUrl, "/test");

                assert.equal(
                    response.status,
                    429
                );

                assert.equal(

                    response.headers.get(
                        "Cache-Control"
                    ),

                    "no-store"
                );
            }
        );
    });


    it("prevents blocked requests from reaching the controller", async () => {

        const limiter = createTestLimiter();

        let controllerCalls = 0;

        await withTestServer(

            app => {

                app.post(
                    "/test",

                    limiter,

                    (req, res) => {

                        controllerCalls += 1;

                        res.json({
                            success: true
                        });
                    }
                );
            },

            async baseUrl => {

                await post(baseUrl, "/test");

                await post(baseUrl, "/test");

                await post(baseUrl, "/test");

                assert.equal(
                    controllerCalls,
                    2
                );
            }
        );
    });

});

describe("Account Login Rate Limiting", () => {

    it("blocks excessive failed attempts against one account", async () => {

        const limiter = createTestLimiter(

            failedLoginOptions(
                getAccountRateLimitKey
            )

        );

        await withTestServer(

            app => {

                app.post(
                    "/login",

                    limiter,

                    (req, res) => {

                        res.status(401).json({
                            success: false
                        });
                    }
                );
            },

            async baseUrl => {

                const body = {

                    email:
                        "customer@example.com"

                };

                const first =
                    await post(
                        baseUrl,
                        "/login",
                        body
                    );

                const second =
                    await post(
                        baseUrl,
                        "/login",
                        body
                    );

                const third =
                    await post(
                        baseUrl,
                        "/login",
                        body
                    );

                assert.equal(
                    first.response.status,
                    401
                );

                assert.equal(
                    second.response.status,
                    401
                );

                assert.equal(
                    third.response.status,
                    429
                );
            }
        );
    });


    it("maintains separate limits for different accounts", async () => {

        const limiter = createTestLimiter(

            failedLoginOptions(
                getAccountRateLimitKey
            )

        );

        await withTestServer(

            app => {

                app.post(
                    "/login",

                    limiter,

                    (req, res) =>
                        res.status(401).json({
                            success: false
                        })
                );
            },

            async baseUrl => {

                const firstAccount = {

                    email:
                        "first@example.com"

                };

                await post(
                    baseUrl,
                    "/login",
                    firstAccount
                );

                await post(
                    baseUrl,
                    "/login",
                    firstAccount
                );

                const blocked =
                    await post(
                        baseUrl,
                        "/login",
                        firstAccount
                    );

                assert.equal(
                    blocked.response.status,
                    429
                );

                const otherAccount =
                    await post(

                        baseUrl,

                        "/login",

                        {
                            email:
                                "second@example.com"
                        }
                    );

                assert.equal(
                    otherAccount.response.status,
                    401
                );
            }
        );
    });


    it("does not count successful login responses as failures", async () => {

        const limiter = createTestLimiter(

            failedLoginOptions(
                getAccountRateLimitKey
            )

        );

        await withTestServer(

            app => {

                app.post(
                    "/login",

                    limiter,

                    (req, res) =>
                        res.json({ success: true })
                );
            },

            async baseUrl => {

                for (let i = 0; i < 5; i++) {

                    const { response } =
                        await post(

                            baseUrl,

                            "/login",

                            {
                                email:
                                    "customer@example.com"
                            }
                        );

                    assert.equal(
                        response.status,
                        200
                    );
                }
            }
        );
    });


    it("does not count server errors as failed credentials", async () => {

        const limiter = createTestLimiter(

            failedLoginOptions(
                getAccountRateLimitKey
            )

        );

        await withTestServer(

            app => {

                app.post(
                    "/login",

                    limiter,

                    (req, res) =>
                        res.status(500).json({
                            success: false
                        })
                );
            },

            async baseUrl => {

                for (let i = 0; i < 5; i++) {

                    const { response } =
                        await post(

                            baseUrl,

                            "/login",

                            {
                                email:
                                    "customer@example.com"
                            }
                        );

                    assert.equal(
                        response.status,
                        500
                    );
                }
            }
        );
    });


    it("normalizes email addresses before applying combined limits", async () => {

        const limiter = createTestLimiter(

            failedLoginOptions(
                getAccountIpRateLimitKey
            )

        );

        await withTestServer(

            app => {

                app.post(
                    "/login",

                    limiter,

                    (req, res) =>
                        res.status(401).json({
                            success: false
                        })
                );
            },

            async baseUrl => {

                await post(

                    baseUrl,

                    "/login",

                    {
                        email:
                            "CUSTOMER@EXAMPLE.COM"
                    }
                );

                await post(

                    baseUrl,

                    "/login",

                    {
                        email:
                            "customer@example.com"
                    }
                );

                const { response } =
                    await post(

                        baseUrl,

                        "/login",

                        {
                            email:
                                " Customer@Example.com "
                        }
                    );

                assert.equal(
                    response.status,
                    429
                );
            }
        );
    });

});

describe("Authenticated User Rate Limiting", () => {

    it("restricts repeated operations by the same user", async () => {

        const limiter = createTestLimiter({

            keyGenerator:
                getAuthenticatedUserRateLimitKey

        });

        await withTestServer(

            app => {

                // Simulate authenticated user metadata.
                app.use((req, res, next) => {

                    req.user = {
                        id: "test-user-one"
                    };

                    next();
                });

                app.post(
                    "/account",

                    limiter,

                    (req, res) =>
                        res.json({ success: true })
                );
            },

            async baseUrl => {

                await post(baseUrl, "/account");

                await post(baseUrl, "/account");

                const { response } =
                    await post(
                        baseUrl,
                        "/account"
                    );

                assert.equal(
                    response.status,
                    429
                );
            }
        );
    });


    it("maintains separate limits for authenticated users", async () => {

        const limiter = createTestLimiter({

            keyGenerator:
                getAuthenticatedUserRateLimitKey

        });

        await withTestServer(

            app => {

                // Test-only simulated authentication.
                app.use((req, res, next) => {

                    req.user = {
                        id: req.body.testUserId
                    };

                    next();
                });

                app.post(
                    "/account",

                    limiter,

                    (req, res) =>
                        res.json({ success: true })
                );
            },

            async baseUrl => {

                const firstUser = {
                    testUserId: "user-one"
                };

                await post(
                    baseUrl,
                    "/account",
                    firstUser
                );

                await post(
                    baseUrl,
                    "/account",
                    firstUser
                );

                const blocked =
                    await post(
                        baseUrl,
                        "/account",
                        firstUser
                    );

                assert.equal(
                    blocked.response.status,
                    429
                );

                const otherUser =
                    await post(

                        baseUrl,

                        "/account",

                        {
                            testUserId:
                                "user-two"
                        }
                    );

                assert.equal(
                    otherUser.response.status,
                    200
                );
            }
        );
    });


    it("shares a rate limit across related account operations", async () => {

        const limiter = createTestLimiter({

            keyGenerator:
                getAuthenticatedUserRateLimitKey

        });

        await withTestServer(

            app => {

                app.use((req, res, next) => {

                    req.user = {
                        id: "test-user"
                    };

                    next();
                });

                const handler =
                    (req, res) =>
                        res.json({
                            success: true
                        });

                app.post(
                    "/revoke-one",
                    limiter,
                    handler
                );

                app.post(
                    "/revoke-others",
                    limiter,
                    handler
                );
            },

            async baseUrl => {

                await post(
                    baseUrl,
                    "/revoke-one"
                );

                await post(
                    baseUrl,
                    "/revoke-others"
                );

                const { response } =
                    await post(
                        baseUrl,
                        "/revoke-one"
                    );

                assert.equal(
                    response.status,
                    429
                );
            }
        );
    });

});
