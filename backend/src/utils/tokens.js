
import jwt from "jsonwebtoken";

import {
    randomBytes,
    createHash
} from "node:crypto";

import {
    getAuthConfig
} from "../config/auth.js";

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidId(value) {
    return (
        typeof value === "string" &&
        UUID_PATTERN.test(value)
    );
}

// Generate a signed JWT access token
export function generateAccessToken(
    userId,
    sessionId,
    config = getAuthConfig()
) {

    if (
        !isValidId(userId) ||
        !isValidId(sessionId)
    ) {
        throw new Error(
            "Invalid user or session identifier."
        );
    }

    return jwt.sign(
        {
            sid: sessionId,
            tokenType: "access"
        },

        config.jwtSecret,

        {
            algorithm: "HS256",

            subject: userId,

            issuer: config.issuer,

            audience: config.audience,

            expiresIn:
                config.accessTokenSeconds
        }
    );
}

// Verify a signed JWT access token
export function verifyAccessToken(
    token,
    config = getAuthConfig()
) {

    const payload = jwt.verify(
        token,

        config.jwtSecret,

        {
            algorithms: ["HS256"],
            issuer: config.issuer,
            audience: config.audience,

            maxAge:
                config.accessTokenSeconds
        }
    );

    if (
        typeof payload !== "object" ||
        payload.tokenType !== "access" ||
        !isValidId(payload.sub) ||
        !isValidId(payload.sid) ||
        !Number.isFinite(payload.exp) ||
        !Number.isFinite(payload.iat)
    ) {
        throw new Error(
            "Invalid access token payload."
        );
    }

    return payload;
}

// Generate a cryptographically secure refresh token
export function generateRefreshToken() {
    return randomBytes(64).toString("hex");
}

// Hash refresh tokens before database storage
export function hashRefreshToken(token) {

    if (
        typeof token !== "string" ||
        !/^[a-f0-9]{128}$/.test(token)
    ) {
        throw new Error(
            "Invalid refresh token."
        );
    }

    return createHash("sha256")
        .update(token, "utf8")
        .digest("hex");
}

// Calculate maximum session expiration
export function getRefreshTokenExpiration(
    config = getAuthConfig()
) {
    return new Date(
        Date.now() +
        config.refreshTokenMaxAge
    );
}
