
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
    config = getAuthConfig(),
    sessionExpiresAt
) {

    if (
        !isValidId(userId) ||
        !isValidId(sessionId)
    ) {

        throw new Error(
            "Invalid user or session identifier."
        );
    }

    const issuedAt =
        Math.floor(Date.now() / 1000);

    let expiresIn =
        config.accessTokenSeconds;

    // Restrict the JWT to the remaining session lifetime
    if (sessionExpiresAt !== undefined) {

        if (
            !(sessionExpiresAt instanceof Date) ||
            !Number.isFinite(
                sessionExpiresAt.getTime()
            )
        ) {

            throw new TypeError(
                "Invalid session expiration date."
            );
        }

        const remainingSeconds = Math.floor(
            (
                sessionExpiresAt.getTime() -
                Date.now()
            ) / 1000
        );

        expiresIn = Math.min(
            config.accessTokenSeconds,
            remainingSeconds
        );

        if (expiresIn < 1) {

            const error = new Error(
                "Invalid or expired session."
            );

            error.status = 401;
            error.statusCode = 401;

            throw error;
        }
    }

    return jwt.sign(
        {
            sid: sessionId,
            tokenType: "access",
            iat: issuedAt
        },

        config.jwtSecret,

        {
            algorithm: "HS256",

            subject: userId,

            issuer: config.issuer,

            audience: config.audience,

            expiresIn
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
