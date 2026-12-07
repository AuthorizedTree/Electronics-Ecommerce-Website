
import { Router } from "express";
import { rateLimit } from "express-rate-limit";

import {
    refreshSession,
    revokeSession
} from "../services/sessionLifecycleService.js";

import {
    ACCESS_COOKIE_NAME,
    REFRESH_COOKIE_NAME,
    setAuthCookies,
    clearAuthCookies
} from "../utils/cookies.js";

import {
    getAuthConfig
} from "../config/auth.js";

const router = Router();

const sessionLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: true,
    legacyHeaders: false,

    message: {
        success: false,
        message:
            "Too many session requests. Please try again later."
    }
});

// Prevent cross-origin session mutations
function requireTrustedOrigin(req, res, next) {

    const allowedOrigin =
        process.env.FRONTEND_URL ||
        "http://localhost:5173";

    if (req.get("Origin") !== allowedOrigin) {

        return res.status(403).json({
            success: false,
            message: "Untrusted request origin."
        });
    }

    next();
}

// POST /api/auth/refresh
router.post(
    "/refresh",
    requireTrustedOrigin,
    sessionLimiter,
    async (req, res, next) => {

        res.set("Cache-Control", "no-store");

        try {

            const config = getAuthConfig();

            const result = await refreshSession(
                req.cookies?.[REFRESH_COOKIE_NAME],
                { config }
            );

            setAuthCookies(
                res,
                {
                    accessToken: result.accessToken,
                    refreshToken: result.refreshToken
                },
                config,
                result.session.expiresAt
            );

            return res.status(200).json({
                success: true,
                message: "Session refreshed.",
                data: {
                    session: result.session
                }
            });

        } catch (error) {

            if (error.statusCode === 401) {

                return res.status(401).json({
                    success: false,
                    message: error.message
                });
            }

            next(error);
        }
    }
);

// POST /api/auth/logout
router.post(
    "/logout",
    requireTrustedOrigin,
    async (req, res, next) => {

        res.set("Cache-Control", "no-store");

        try {

            const config = getAuthConfig();

            await revokeSession(
                {
                    refreshToken:
                        req.cookies?.[REFRESH_COOKIE_NAME],

                    accessToken:
                        req.cookies?.[ACCESS_COOKIE_NAME]
                },
                { config }
            );

            clearAuthCookies(res, config);

            return res.status(200).json({
                success: true,
                message: "Signed out successfully."
            });

        } catch (error) {

            next(error);
        }
    }
);

export default router;
