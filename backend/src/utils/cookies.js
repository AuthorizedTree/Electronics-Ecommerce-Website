
import {
    getAuthConfig
} from "../config/auth.js";

import {
    getSessionCredentialLifetimes
} from "./sessionExpiration.js";

export const ACCESS_COOKIE_NAME =
    "access_token";

export const REFRESH_COOKIE_NAME =
    "refresh_token";

// Shared authentication cookie configuration
function getCookieOptions(config) {
    return {
        httpOnly: true,
        secure: config.secure,
        sameSite: config.sameSite
    };
}

// Send authentication cookies to the client
// Send authentication cookies without extending the session
export function setAuthCookies(
    res,
    {
        accessToken,
        refreshToken
    },
    config = getAuthConfig(),
    sessionExpiresAt
) {

    const lifetimes =
        getSessionCredentialLifetimes(
            sessionExpiresAt,
            config
        );

    // Do not issue credentials for expired sessions
    if (lifetimes.accessExpiresInSeconds < 1) {

        clearAuthCookies(res, config);

        const error = new Error(
            "Invalid or expired session."
        );

        error.status = 401;
        error.statusCode = 401;

        throw error;
    }

    const options =
        getCookieOptions(config);

    // Set the access token cookie
    res.cookie(
        ACCESS_COOKIE_NAME,
        accessToken,
        {
            ...options,
            path: "/",
            maxAge: lifetimes.accessMaxAge
        }
    );

    // Set the refresh token cookie
    res.cookie(
        REFRESH_COOKIE_NAME,
        refreshToken,
        {
            ...options,
            path: "/api/auth",
            maxAge: lifetimes.refreshMaxAge
        }
    );
}


// Remove authentication cookies
export function clearAuthCookies(
    res,
    config = getAuthConfig()
) {

    const options =
        getCookieOptions(config);

    res.clearCookie(
        ACCESS_COOKIE_NAME,
        {
            ...options,
            path: "/"
        }
    );

    res.clearCookie(
        REFRESH_COOKIE_NAME,
        {
            ...options,
            path: "/api/auth"
        }
    );
}
