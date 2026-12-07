
import {
    createHash
} from "node:crypto";

import {
    isIP
} from "node:net";

import {
    ipKeyGenerator
} from "express-rate-limit";


// Create a deterministic hash for rate limiting keys
function hashKey(value) {

    return createHash("sha256")

        .update(value, "utf8")

        .digest("hex");
}


// Normalize submitted login email addresses
export function normalizeRateLimitEmail(email) {

    if (
        typeof email !== "string" ||
        email.length > 254
    ) {

        return null;
    }

    const normalized =
        email.trim().toLowerCase();

    if (
        normalized.length === 0 ||
        !/^[^\s@]+@[^\s@]+$/.test(normalized)
    ) {

        return null;
    }

    return normalized;
}


// Normalize IPv4 and IPv6 client addresses
export function getIpRateLimitKey(req) {

    const ip =
        req.ip ||
        req.socket?.remoteAddress;

    if (
        typeof ip !== "string" ||
        isIP(ip) === 0
    ) {

        return "ip:unknown";
    }

    return `ip:${ipKeyGenerator(ip, 56)}`;
}


// Generate an account-specific login key
export function getAccountRateLimitKey(req) {

    const email =
        normalizeRateLimitEmail(
            req.validatedBody?.email ??
            req.body?.email
        );

    if (!email) {

        return `invalid-account:${getIpRateLimitKey(req)}`;
    }

    return `account:${hashKey(email)}`;
}


// Generate a combined account and IP key
export function getAccountIpRateLimitKey(req) {

    const accountKey =
        getAccountRateLimitKey(req);

    const ipKey =
        getIpRateLimitKey(req);

    return `account-ip:${hashKey(
        `${accountKey}|${ipKey}`
    )}`;
}


// Generate a key for authenticated account operations
export function getAuthenticatedUserRateLimitKey(req) {

    const userId = req.user?.id;

    if (
        typeof userId !== "string" ||
        userId.length === 0
    ) {

        return `unauthenticated:${getIpRateLimitKey(req)}`;
    }

    return `user:${hashKey(userId)}`;
}
