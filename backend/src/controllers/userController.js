
import { ZodError } from "zod";

import {
    getUserProfile,
    updateUserProfile,
    changeUserPassword,
    getUserSessions,
    revokeUserSession,
    revokeOtherSessions
} from "../services/userService.js";

import {
    clearAuthCookies
} from "../utils/cookies.js";

import {
    getAuthConfig
} from "../config/auth.js";

// Handle account management errors
function handleUserError(error, res, next) {

    if (error instanceof ZodError) {

        return res.status(400).json({

            success: false,

            message: "Validation failed.",

            errors: error.issues.map(issue => ({

                field: issue.path.join("."),

                message: issue.message

            }))

        });
    }

    const statusCode =
        error.statusCode || error.status;

    if ([400, 401, 403, 404, 409].includes(statusCode)) {

        return res.status(statusCode).json({

            success: false,

            message: error.message

        });
    }

    return next(error);
}

// Retrieve the authenticated session ID
function requireSessionId(req) {

    const sessionId = req.auth?.sessionId;

    if (!sessionId) {

        const error = new Error(
            "Authentication required."
        );

        error.statusCode = 401;

        throw error;
    }

    return sessionId;
}

// GET /api/users/profile
export async function getProfile(req, res, next) {

    try {

        const user = await getUserProfile(
            req.user.id
        );

        return res.status(200).json({

            success: true,

            data: user

        });

    } catch (error) {

        return handleUserError(
            error,
            res,
            next
        );
    }
}

// PATCH /api/users/profile
export async function updateProfile(req, res, next) {

    try {

        const user = await updateUserProfile(
            req.user.id,
            req.body
        );

        return res.status(200).json({

            success: true,

            message: "Profile updated successfully.",

            data: user

        });

    } catch (error) {

        return handleUserError(
            error,
            res,
            next
        );
    }
}

// PATCH /api/users/password
export async function changePassword(req, res, next) {

    try {

        const config = getAuthConfig();

        const result = await changeUserPassword(
            req.user.id,
            req.body
        );

        // Remove the now-invalid browser credentials
        clearAuthCookies(res, config);

        return res.status(200).json({

            success: true,

            message:
                "Password changed successfully. Please sign in again.",

            data: result

        });

    } catch (error) {

        return handleUserError(
            error,
            res,
            next
        );
    }
}

// GET /api/users/sessions
export async function getSessions(req, res, next) {

    try {

        const currentSessionId =
            requireSessionId(req);

        const sessions = await getUserSessions(
            req.user.id,
            currentSessionId
        );

        return res.status(200).json({

            success: true,

            count: sessions.length,

            data: sessions

        });

    } catch (error) {

        return handleUserError(
            error,
            res,
            next
        );
    }
}

// DELETE /api/users/sessions/:id
export async function revokeSession(req, res, next) {

    try {

        const currentSessionId =
            requireSessionId(req);

        const result = await revokeUserSession(
            req.user.id,
            req.params.id,
            currentSessionId
        );

        return res.status(200).json({

            success: true,

            message: "Session revoked successfully.",

            data: result

        });

    } catch (error) {

        return handleUserError(
            error,
            res,
            next
        );
    }
}

// DELETE /api/users/sessions/others
export async function revokeAllOtherSessions(
    req,
    res,
    next
) {

    try {

        const currentSessionId =
            requireSessionId(req);

        const result = await revokeOtherSessions(
            req.user.id,
            currentSessionId
        );

        return res.status(200).json({

            success: true,

            message: "Other sessions revoked successfully.",

            data: result

        });

    } catch (error) {

        return handleUserError(
            error,
            res,
            next
        );
    }
}
