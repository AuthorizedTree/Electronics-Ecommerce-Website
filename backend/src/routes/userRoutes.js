
import { Router } from "express";

import { rateLimit } from "express-rate-limit";

import authenticate from "../middleware/authenticate.js";

import {
    validateOrigin
} from "../middleware/validateOrigin.js";

import {
    getProfile,
    updateProfile,
    changePassword,
    getSessions,
    revokeSession,
    revokeAllOtherSessions
} from "../controllers/userController.js";

// Protect password verification from excessive attempts
const passwordChangeLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    limit: 5,

    standardHeaders: true,

    legacyHeaders: false,

    message: {

        success: false,

        message:
            "Too many password change attempts. Please try again later."

    }

});

export function createUserRouter({

    authenticateRequest = authenticate

} = {}) {

    const router = Router();

    // All account management endpoints
    // require an authenticated user
    router.use(authenticateRequest);

    // Retrieve personal information
    router.get(
        "/profile",
        getProfile
    );

    // Update personal information
    router.patch(
        "/profile",
        validateOrigin,
        updateProfile
    );

    // Change the account password
    router.patch(
        "/password",
        validateOrigin,
        passwordChangeLimiter,
        changePassword
    );

    // Retrieve active sessions
    router.get(
        "/sessions",
        getSessions
    );

    // Revoke every session except the current one
    router.delete(
        "/sessions/others",
        validateOrigin,
        revokeAllOtherSessions
    );

    // Revoke a specific session
    router.delete(
        "/sessions/:id",
        validateOrigin,
        revokeSession
    );

    return router;
}

export default createUserRouter;
