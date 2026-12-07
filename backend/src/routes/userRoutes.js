
import { Router } from "express";

import authenticate from
    "../middleware/authenticate.js";

import {
    validateOrigin
} from "../middleware/validateOrigin.js";

import {
    passwordChangeLimiter,
    profileUpdateLimiter,
    sessionRevocationLimiter
} from "../middleware/rateLimiters.js";

import {
    getProfile,
    updateProfile,
    changePassword,
    getSessions,
    revokeSession,
    revokeAllOtherSessions
} from "../controllers/userController.js";


export function createUserRouter({

    authenticateRequest = authenticate

} = {}) {

    const router = Router();

    // All account management endpoints
    // require authentication.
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

        profileUpdateLimiter,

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

        sessionRevocationLimiter,

        revokeAllOtherSessions
    );

    // Revoke a specific session
    router.delete(
        "/sessions/:id",

        validateOrigin,

        sessionRevocationLimiter,

        revokeSession
    );

    return router;
}


export default createUserRouter;
