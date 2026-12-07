
import {
    describe,
    it
} from "node:test";

import assert from "node:assert/strict";

import {
    getSecurityConfig
} from "../../config/security.js";


describe("Security Configuration", () => {

    it("disables HSTS in development", () => {

        const config = getSecurityConfig({

            NODE_ENV: "development"

        });

        assert.equal(
            config.strictTransportSecurity,
            false
        );
    });


    it("disables HSTS in the test environment", () => {

        const config = getSecurityConfig({

            NODE_ENV: "test"

        });

        assert.equal(
            config.strictTransportSecurity,
            false
        );
    });


    it("enables HSTS in production", () => {

        const config = getSecurityConfig({

            NODE_ENV: "production"

        });

        assert.equal(

            config.strictTransportSecurity.maxAge,

            31536000

        );
    });


    it("does not enable HSTS preload automatically", () => {

        const config = getSecurityConfig({

            NODE_ENV: "production"

        });

        assert.equal(

            config.strictTransportSecurity.preload,

            false

        );
    });


    it("does not automatically enforce HSTS on subdomains", () => {

        const config = getSecurityConfig({

            NODE_ENV: "production"

        });

        assert.equal(

            config.strictTransportSecurity.includeSubDomains,

            false

        );
    });


    it("disables HTTPS upgrades during development", () => {

        const config = getSecurityConfig({

            NODE_ENV: "development"

        });

        assert.equal(

            config.contentSecurityPolicy.directives
                .upgradeInsecureRequests,

            null

        );
    });


    it("enables HTTPS upgrades in production", () => {

        const config = getSecurityConfig({

            NODE_ENV: "production"

        });

        assert.deepEqual(

            config.contentSecurityPolicy.directives
                .upgradeInsecureRequests,

            []

        );
    });


    it("blocks default content sources", () => {

        const config = getSecurityConfig({});

        assert.deepEqual(

            config.contentSecurityPolicy.directives
                .defaultSrc,

            ["'none'"]

        );
    });


    it("blocks framing of API documents", () => {

        const config = getSecurityConfig({});

        assert.deepEqual(

            config.contentSecurityPolicy.directives
                .frameAncestors,

            ["'none'"]

        );

        assert.equal(

            config.xFrameOptions.action,

            "deny"

        );
    });


    it("blocks script execution in API documents", () => {

        const config = getSecurityConfig({});

        assert.deepEqual(

            config.contentSecurityPolicy.directives
                .scriptSrc,

            ["'none'"]

        );
    });


    it("uses a restrictive referrer policy", () => {

        const config = getSecurityConfig({});

        assert.equal(

            config.referrerPolicy.policy,

            "no-referrer"

        );
    });


    it("restricts cross-origin resource embedding", () => {

        const config = getSecurityConfig({});

        assert.equal(

            config.crossOriginResourcePolicy.policy,

            "same-origin"

        );
    });


    it("prevents MIME type sniffing", () => {

        const config = getSecurityConfig({});

        assert.equal(

            config.xContentTypeOptions,

            true

        );
    });


    it("removes framework disclosure", () => {

        const config = getSecurityConfig({});

        assert.equal(

            config.xPoweredBy,

            true

        );
    });


    it("returns independent configuration objects", () => {

        const first =
            getSecurityConfig({});

        const second =
            getSecurityConfig({});

        first.contentSecurityPolicy.directives
            .defaultSrc.push("'self'");

        assert.deepEqual(

            second.contentSecurityPolicy.directives
                .defaultSrc,

            ["'none'"]

        );
    });

});
