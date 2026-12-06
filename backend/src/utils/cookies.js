
import {
    getAuthConfig
} from "../config/auth.js";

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
export function setAuthCookies(
    res,
    {
        accessToken,
        refreshToken
    },
    config = getAuthConfig()
) {

    const options =
        getCookieOptions(config);

    res.cookie(
        ACCESS_COOKIE_NAME,

        accessToken,

        {
            ...options,
            path: "/",
            maxAge:
                config.accessTokenMaxAge
        }
    );

    res.cookie(
        REFRESH_COOKIE_NAME,

        refreshToken,

        {
            ...options,
            path: "/api/auth",
            maxAge:
                config.refreshTokenMaxAge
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
