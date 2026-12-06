
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import jwt from "jsonwebtoken";

import {
    randomBytes,
    randomUUID
} from "node:crypto";

import {
    generateAccessToken,
    verifyAccessToken,
    generateRefreshToken,
    hashRefreshToken,
    getRefreshTokenExpiration
} from "../../utils/tokens.js";

const config = {
    jwtSecret: randomBytes(64),
    issuer: "electronicshub-api",
    audience: "electronicshub-web",
    accessTokenSeconds: 900,
    refreshTokenMaxAge:
        7 * 24 * 60 * 60 * 1000
};

const userId = randomUUID();
const sessionId = randomUUID();

describe("JWT and Refresh Token Security", () => {

    it("generates a valid signed JWT", () => {
        const token = generateAccessToken(
            userId,
            sessionId,
            config
        );

        assert.equal(
            token.split(".").length,
            3
        );
    });

    it("verifies the user identifier", () => {
        const token = generateAccessToken(
            userId,
            sessionId,
            config
        );

        const payload =
            verifyAccessToken(token, config);

        assert.equal(payload.sub, userId);
    });

    it("verifies the session identifier", () => {
        const token = generateAccessToken(
            userId,
            sessionId,
            config
        );

        const payload =
            verifyAccessToken(token, config);

        assert.equal(payload.sid, sessionId);
    });

    it("uses the configured token lifetime", () => {
        const token = generateAccessToken(
            userId,
            sessionId,
            config
        );

        const payload =
            verifyAccessToken(token, config);

        assert.equal(
            payload.exp - payload.iat,
            900
        );
    });

    it("rejects tokens signed with another secret", () => {
        const token = generateAccessToken(
            userId,
            sessionId,
            config
        );

        assert.throws(() =>
            verifyAccessToken(token, {
                ...config,
                jwtSecret: randomBytes(64)
            })
        );
    });

    it("rejects incorrect token issuers", () => {
        const token = generateAccessToken(
            userId,
            sessionId,
            config
        );

        assert.throws(() =>
            verifyAccessToken(token, {
                ...config,
                issuer: "untrusted-api"
            })
        );
    });

    it("rejects incorrect token audiences", () => {
        const token = generateAccessToken(
            userId,
            sessionId,
            config
        );

        assert.throws(() =>
            verifyAccessToken(token, {
                ...config,
                audience: "untrusted-client"
            })
        );
    });

    it("rejects expired access tokens", () => {
        const token = generateAccessToken(
            userId,
            sessionId,
            {
                ...config,
                accessTokenSeconds: -1
            }
        );

        assert.throws(
            () => verifyAccessToken(token, config),
            { name: "TokenExpiredError" }
        );
    });

    it("rejects tampered token signatures", () => {
        const token = generateAccessToken(
            userId,
            sessionId,
            config
        );

        const parts = token.split(".");

        parts[2] =
            (parts[2][0] === "A" ? "B" : "A") +
            parts[2].slice(1);

        assert.throws(() =>
            verifyAccessToken(
                parts.join("."),
                config
            )
        );
    });

    it("rejects malformed tokens", () => {
        assert.throws(() =>
            verifyAccessToken(
                "invalid-token",
                config
            )
        );
    });

    it("rejects unsupported signing algorithms", () => {
        const token = jwt.sign(
            {
                sid: sessionId,
                tokenType: "access"
            },
            config.jwtSecret,
            {
                algorithm: "HS384",
                subject: userId,
                issuer: config.issuer,
                audience: config.audience,
                expiresIn: 900
            }
        );

        assert.throws(() =>
            verifyAccessToken(token, config)
        );
    });

    it("rejects incorrect token types", () => {
        const token = jwt.sign(
            {
                sid: sessionId,
                tokenType: "refresh"
            },
            config.jwtSecret,
            {
                algorithm: "HS256",
                subject: userId,
                issuer: config.issuer,
                audience: config.audience,
                expiresIn: 900
            }
        );

        assert.throws(
            () => verifyAccessToken(token, config),
            /Invalid access token payload/
        );
    });

    it("rejects invalid user identifiers", () => {
        assert.throws(() =>
            generateAccessToken(
                "invalid-user-id",
                sessionId,
                config
            )
        );
    });

    it("generates 128-character refresh tokens", () => {
        const token = generateRefreshToken();

        assert.equal(token.length, 128);

        assert.match(
            token,
            /^[a-f0-9]{128}$/
        );
    });

    it("generates unique refresh tokens", () => {
        assert.notEqual(
            generateRefreshToken(),
            generateRefreshToken()
        );
    });

    it("generates 64-character refresh token hashes", () => {
        const hash = hashRefreshToken(
            generateRefreshToken()
        );

        assert.match(
            hash,
            /^[a-f0-9]{64}$/
        );
    });

    it("produces consistent refresh token hashes", () => {
        const token = generateRefreshToken();

        assert.equal(
            hashRefreshToken(token),
            hashRefreshToken(token)
        );
    });

    it("rejects invalid refresh tokens", () => {
        assert.throws(() =>
            hashRefreshToken("invalid-token")
        );
    });

    it("calculates session expiration", () => {
        const before = Date.now();

        const expiration =
            getRefreshTokenExpiration(config);

        const after = Date.now();

        assert.ok(
            expiration.getTime() >=
            before + config.refreshTokenMaxAge
        );

        assert.ok(
            expiration.getTime() <=
            after + config.refreshTokenMaxAge
        );
    });
});
