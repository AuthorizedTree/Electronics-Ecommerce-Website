
import {
    rateLimit
} from "express-rate-limit";

import {
    RATE_LIMIT_POLICIES
} from "../config/rateLimit.js";

import {
    getAccountRateLimitKey,
    getAccountIpRateLimitKey,
    getAuthenticatedUserRateLimitKey
} from "../utils/rateLimitKeys.js";


// Return a consistent rate limiting response
function handleRateLimit(req, res) {

    res.set("Cache-Control", "no-store");

    return res.status(429).json({

        success: false,

        message:
            "Too many requests. Please try again later."

    });
}


// Create an authentication rate limiter
export function createRateLimiter(
    policy,
    options = {}
) {

    return rateLimit({

        windowMs: policy.windowMs,

        limit: policy.limit,

        standardHeaders: "draft-8",

        legacyHeaders: false,

        statusCode: 429,

        passOnStoreError: false,

        handler: handleRateLimit,

        ...options

    });
}


// Restrict total login attempts per IP address
export const loginIpLimiter =
    createRateLimiter(

        RATE_LIMIT_POLICIES.loginIp,

        {
            identifier: "login-ip"
        }

    );


// Restrict failed login attempts per account and IP
export const loginAccountIpLimiter =
    createRateLimiter(

        RATE_LIMIT_POLICIES.loginAccountIp,

        {

            identifier: "login-account-ip",

            keyGenerator:
                getAccountIpRateLimitKey,

            skipSuccessfulRequests: true,

            requestWasSuccessful:
                (req, res) =>
                    res.statusCode !== 401

        }

    );


// Restrict failed login attempts across IP addresses
export const loginAccountLimiter =
    createRateLimiter(

        RATE_LIMIT_POLICIES.loginAccount,

        {

            identifier: "login-account",

            keyGenerator:
                getAccountRateLimitKey,

            skipSuccessfulRequests: true,

            requestWasSuccessful:
                (req, res) =>
                    res.statusCode !== 401
 
        }

    );


// Restrict public account registration
export const registrationLimiter =
    createRateLimiter(

        RATE_LIMIT_POLICIES.registration,

        {
            identifier: "registration"
        }

    );


// Restrict authentication token renewal
export const refreshLimiter =
    createRateLimiter(

        RATE_LIMIT_POLICIES.refresh,

        {
            identifier: "refresh"
        }

    );


// Restrict authenticated password changes
export const passwordChangeLimiter =
    createRateLimiter(

        RATE_LIMIT_POLICIES.passwordChange,

        {

            identifier: "password-change",

            keyGenerator:
                getAuthenticatedUserRateLimitKey

        }

    );


// Restrict session revocation operations
export const sessionRevocationLimiter =
    createRateLimiter(

        RATE_LIMIT_POLICIES.sessionRevocation,

        {

            identifier: "session-revocation",

            keyGenerator:
                getAuthenticatedUserRateLimitKey

        }

    );


// Restrict profile modification operations
export const profileUpdateLimiter =
    createRateLimiter(

        RATE_LIMIT_POLICIES.profileUpdate,

        {

            identifier: "profile-update",

            keyGenerator:
                getAuthenticatedUserRateLimitKey

        }

    );
