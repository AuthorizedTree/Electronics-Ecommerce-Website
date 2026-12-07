
import {
    describe,
    it
} from "node:test";

import assert from "node:assert/strict";

import {
    normalizeRateLimitEmail,
    getIpRateLimitKey,
    getAccountRateLimitKey,
    getAccountIpRateLimitKey,
    getAuthenticatedUserRateLimitKey
} from "../../utils/rateLimitKeys.js";


function createRequest({

    ip = "192.0.2.10",

    email = "customer@example.com",

    userId

} = {}) {

    return {

        ip,

        body: {
            email
        },

        user: userId
            ? { id: userId }
            : undefined

    };
}


describe("Rate Limiting Email Normalization", () => {

    it("normalizes uppercase email addresses", () => {

        assert.equal(

            normalizeRateLimitEmail(
                "CUSTOMER@EXAMPLE.COM"
            ),

            "customer@example.com"

        );
    });


    it("removes surrounding whitespace", () => {

        assert.equal(

            normalizeRateLimitEmail(
                " customer@example.com "
            ),

            "customer@example.com"

        );
    });


    it("rejects missing email addresses", () => {

        assert.equal(

            normalizeRateLimitEmail(undefined),

            null

        );
    });


    it("rejects non-string email addresses", () => {

        assert.equal(

            normalizeRateLimitEmail(12345),

            null

        );
    });


    it("rejects malformed email addresses", () => {

        assert.equal(

            normalizeRateLimitEmail(
                "invalid-email"
            ),

            null

        );
    });


    it("rejects oversized email addresses", () => {

        assert.equal(

            normalizeRateLimitEmail(
                "a".repeat(255) + "@example.com"
            ),

            null

        );
    });

});


describe("IP Rate Limiting Keys", () => {

    it("generates deterministic IPv4 keys", () => {

        const req = createRequest();

        assert.equal(

            getIpRateLimitKey(req),

            getIpRateLimitKey(req)

        );
    });


    it("distinguishes different IPv4 addresses", () => {

        assert.notEqual(

            getIpRateLimitKey(
                createRequest({
                    ip: "192.0.2.10"
                })
            ),

            getIpRateLimitKey(
                createRequest({
                    ip: "192.0.2.11"
                })
            )

        );
    });


    it("groups IPv6 addresses within the same subnet", () => {

        assert.equal(

            getIpRateLimitKey(
                createRequest({
                    ip: "2001:db8:abcd:1201::1"
                })
            ),

            getIpRateLimitKey(
                createRequest({
                    ip: "2001:db8:abcd:12ff::2"
                })
            )

        );
    });


    it("distinguishes separate IPv6 subnets", () => {

        assert.notEqual(

            getIpRateLimitKey(
                createRequest({
                    ip: "2001:db8:abcd:1201::1"
                })
            ),

            getIpRateLimitKey(
                createRequest({
                    ip: "2001:db8:abcd:1301::1"
                })
            )

        );
    });


    it("handles missing IP addresses", () => {

        assert.equal(

            getIpRateLimitKey({}),

            "ip:unknown"

        );
    });


    it("uses the socket address when necessary", () => {

        assert.equal(

            getIpRateLimitKey({

                socket: {

                    remoteAddress: "192.0.2.10"

                }

            }),

            getIpRateLimitKey(
                createRequest()
            )

        );
    });

});


describe("Account Rate Limiting Keys", () => {

    it("generates the same key for normalized emails", () => {

        assert.equal(

            getAccountRateLimitKey(
                createRequest({
                    email: "CUSTOMER@EXAMPLE.COM"
                })
            ),

            getAccountRateLimitKey(
                createRequest({
                    email: "customer@example.com"
                })
            )

        );
    });


    it("does not expose raw email addresses", () => {

        const key =
            getAccountRateLimitKey(
                createRequest()
            );

        assert.equal(

            key.includes("customer@example.com"),

            false

        );
    });


    it("distinguishes different accounts", () => {

        assert.notEqual(

            getAccountRateLimitKey(
                createRequest({
                    email: "first@example.com"
                })
            ),

            getAccountRateLimitKey(
                createRequest({
                    email: "second@example.com"
                })
            )

        );
    });


    it("shares account limits across different IP addresses", () => {

        assert.equal(

            getAccountRateLimitKey(
                createRequest({
                    ip: "192.0.2.10"
                })
            ),

            getAccountRateLimitKey(
                createRequest({
                    ip: "192.0.2.11"
                })
            )

        );
    });


    it("prioritizes validated request information", () => {

        const req = createRequest({

            email: "unvalidated@example.com"

        });

        req.validatedBody = {

            email: "customer@example.com"

        };

        assert.equal(

            getAccountRateLimitKey(req),

            getAccountRateLimitKey(
                createRequest()
            )

        );
    });


    it("uses an IP fallback for malformed account identifiers", () => {

        const key =
            getAccountRateLimitKey(
                createRequest({
                    email: "invalid-email"
                })
            );

        assert.ok(

            key.startsWith("invalid-account:")

        );
    });


    it("distinguishes account and IP combinations", () => {

        assert.notEqual(

            getAccountIpRateLimitKey(
                createRequest({
                    ip: "192.0.2.10"
                })
            ),

            getAccountIpRateLimitKey(
                createRequest({
                    ip: "192.0.2.11"
                })
            )

        );
    });


    it("distinguishes accounts sharing an IP address", () => {

        assert.notEqual(

            getAccountIpRateLimitKey(
                createRequest({
                    email: "first@example.com"
                })
            ),

            getAccountIpRateLimitKey(
                createRequest({
                    email: "second@example.com"
                })
            )

        );
    });

});


describe("Authenticated User Rate Limiting Keys", () => {

    it("generates deterministic user keys", () => {

        const req = createRequest({

            userId: "user-one"

        });

        assert.equal(

            getAuthenticatedUserRateLimitKey(req),

            getAuthenticatedUserRateLimitKey(req)

        );
    });


    it("distinguishes different authenticated users", () => {

        assert.notEqual(

            getAuthenticatedUserRateLimitKey(
                createRequest({
                    userId: "user-one"
                })
            ),

            getAuthenticatedUserRateLimitKey(
                createRequest({
                    userId: "user-two"
                })
            )

        );
    });


    it("shares user limits across different IP addresses", () => {

        assert.equal(

            getAuthenticatedUserRateLimitKey(
                createRequest({

                    userId: "user-one",

                    ip: "192.0.2.10"

                })
            ),

            getAuthenticatedUserRateLimitKey(
                createRequest({

                    userId: "user-one",

                    ip: "192.0.2.11"

                })
            )

        );
    });


    it("provides a fallback for unauthenticated requests", () => {

        const key =
            getAuthenticatedUserRateLimitKey(
                createRequest()
            );

        assert.ok(

            key.startsWith("unauthenticated:")

        );
    });

});
