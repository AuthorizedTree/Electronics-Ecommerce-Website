
import {
    describe,
    it
} from "node:test";

import assert from "node:assert/strict";

import {

    getCsrfConfig,

    CSRF_HEADER_NAME,

    CSRF_HEADER_VALUE,

    SAFE_HTTP_METHODS,

    PROTECTED_HTTP_METHODS

} from "../../config/csrf.js";


describe("CSRF Configuration", () => {

    it("uses the local development origin by default", () => {

        const config = getCsrfConfig({});

        assert.equal(
            config.trustedOrigin,
            "http://localhost:5173"
        );
    });


    it("accepts a custom development origin", () => {

        const config = getCsrfConfig({
            FRONTEND_URL:
                "http://localhost:3000"
        });

        assert.equal(
            config.trustedOrigin,
            "http://localhost:3000"
        );
    });


    it("accepts a production HTTPS origin", () => {

        const config = getCsrfConfig({

            NODE_ENV: "production",

            FRONTEND_URL:
                "https://shop.example.com"

        });

        assert.equal(

            config.trustedOrigin,

            "https://shop.example.com"

        );
    });


    it("rejects missing production origins", () => {

        assert.throws(() => {

            getCsrfConfig({
                NODE_ENV: "production"
            });

        }, /FRONTEND_URL/);
    });


    it("rejects HTTP production origins", () => {

        assert.throws(() => {

            getCsrfConfig({

                NODE_ENV: "production",

                FRONTEND_URL:
                    "http://shop.example.com"

            });

        }, /HTTPS/);
    });


    it("rejects wildcard origins", () => {

        assert.throws(() => {

            getCsrfConfig({
                FRONTEND_URL: "*"
            });

        }, /FRONTEND_URL/);
    });


    it("rejects null origin strings", () => {

        assert.throws(() => {

            getCsrfConfig({
                FRONTEND_URL: "null"
            });

        }, /FRONTEND_URL/);
    });


    it("rejects empty origins", () => {

        assert.throws(() => {

            getCsrfConfig({
                FRONTEND_URL: ""
            });

        }, /FRONTEND_URL/);
    });


    it("rejects origins containing paths", () => {

        assert.throws(() => {

            getCsrfConfig({

                FRONTEND_URL:
                    "https://shop.example.com/login"

            });

        }, /FRONTEND_URL/);
    });


    it("rejects trailing slashes", () => {

        assert.throws(() => {

            getCsrfConfig({

                FRONTEND_URL:
                    "https://shop.example.com/"

            });

        }, /FRONTEND_URL/);
    });


    it("rejects origins containing query strings", () => {

        assert.throws(() => {

            getCsrfConfig({

                FRONTEND_URL:
                    "https://shop.example.com?a=1"

            });

        }, /FRONTEND_URL/);
    });


    it("rejects origins containing fragments", () => {

        assert.throws(() => {

            getCsrfConfig({

                FRONTEND_URL:
                    "https://shop.example.com#test"

            });

        }, /FRONTEND_URL/);
    });


    it("rejects embedded credentials", () => {

        assert.throws(() => {

            getCsrfConfig({

                FRONTEND_URL:
                    "https://user:password@shop.example.com"

            });

        }, /FRONTEND_URL/);
    });


    it("rejects unsupported protocols", () => {

        assert.throws(() => {

            getCsrfConfig({

                FRONTEND_URL:
                    "ftp://shop.example.com"

            });

        }, /FRONTEND_URL/);
    });


    it("defines the required custom header", () => {

        const config = getCsrfConfig({});

        assert.equal(
            config.headerName,
            CSRF_HEADER_NAME
        );

        assert.equal(
            config.headerValue,
            CSRF_HEADER_VALUE
        );

        assert.equal(
            config.headerName,
            "X-CSRF-Protection"
        );

        assert.equal(
            config.headerValue,
            "1"
        );
    });


    it("defines safe HTTP methods", () => {

        assert.deepEqual(

            SAFE_HTTP_METHODS,

            [
                "GET",
                "HEAD",
                "OPTIONS"
            ]

        );
    });


    it("defines protected HTTP methods", () => {

        assert.deepEqual(

            PROTECTED_HTTP_METHODS,

            [
                "POST",
                "PUT",
                "PATCH",
                "DELETE"
            ]

        );
    });


    it("returns immutable configuration", () => {

        assert.equal(

            Object.isFrozen(
                getCsrfConfig({})
            ),

            true

        );
    });

});
