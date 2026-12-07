
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
    setAuthCookies,
    clearAuthCookies
} from "../../utils/cookies.js";

const config = {
    secure: true,
    sameSite: "strict",
    accessTokenMaxAge: 900000,
    refreshTokenMaxAge: 604800000
};

const tokens = {
    accessToken: "mock-access-token",
    refreshToken: "mock-refresh-token"
};

function createMockResponse() {

    const cookies = [];
    const clearedCookies = [];

    return {
        cookies,
        clearedCookies,

        cookie(name, value, options) {
            cookies.push({
                name,
                value,
                options
            });
        },

        clearCookie(name, options) {
            clearedCookies.push({
                name,
                options
            });
        }
    };
}

describe("Authentication Cookies", () => {

    it("creates two authentication cookies", () => {
        const res = createMockResponse();

        setAuthCookies(
            res,
            tokens,
            config,
            new Date(
                Date.now() +
                config.refreshTokenMaxAge +
                60000
            )
        );

        assert.equal(res.cookies.length, 2);
    });

    it("sets HTTP-only cookies", () => {
        const res = createMockResponse();

        setAuthCookies(
            res,
            tokens,
            config,
            new Date(
                Date.now() +
                config.refreshTokenMaxAge +
                60000
            )
        );

        assert.ok(
            res.cookies.every(
                cookie => cookie.options.httpOnly
            )
        );
    });

    it("sets secure cookies in production configuration", () => {
        const res = createMockResponse();

        setAuthCookies(
            res,
            tokens,
            config,
            new Date(
                Date.now() +
                config.refreshTokenMaxAge +
                60000
            )
        );

        assert.ok(
            res.cookies.every(
                cookie => cookie.options.secure
            )
        );
    });

    it("uses the configured SameSite policy", () => {
        const res = createMockResponse();

        setAuthCookies(
            res,
            tokens,
            config,
            new Date(
                Date.now() +
                config.refreshTokenMaxAge +
                60000
            )
        );

        assert.ok(
            res.cookies.every(
                cookie =>
                    cookie.options.sameSite === "strict"
            )
        );
    });

    it("sets the access token expiration", () => {
        const res = createMockResponse();

        setAuthCookies(
            res,
            tokens,
            config,
            new Date(
                Date.now() +
                config.refreshTokenMaxAge +
                60000
            )
        );

        assert.equal(
            res.cookies[0].options.maxAge,
            900000
        );
    });

    it("sets the refresh token expiration", () => {
        const res = createMockResponse();

        setAuthCookies(
            res,
            tokens,
            config,
            new Date(
                Date.now() +
                config.refreshTokenMaxAge +
                60000
            )
        );

        assert.equal(
            res.cookies[1].options.maxAge,
            604800000
        );
    });

    it("restricts the refresh cookie path", () => {
        const res = createMockResponse();

        setAuthCookies(
            res,
            tokens,
            config,
            new Date(
                Date.now() +
                config.refreshTokenMaxAge +
                60000
            )
        );

        assert.equal(
            res.cookies[1].options.path,
            "/api/auth"
        );
    });

    it("clears cookies using matching paths", () => {
        const res = createMockResponse();

        clearAuthCookies(res, config);

        assert.equal(
            res.clearedCookies.length,
            2
        );

        assert.equal(
            res.clearedCookies[0].name,
            "access_token"
        );

        assert.equal(
            res.clearedCookies[0].options.path,
            "/"
        );

        assert.equal(
            res.clearedCookies[1].name,
            "refresh_token"
        );

        assert.equal(
            res.clearedCookies[1].options.path,
            "/api/auth"
        );
    });
});
