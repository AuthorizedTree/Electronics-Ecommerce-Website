
import { Router } from "express";

import {
    register,
    login,
    getMe
} from "../controllers/authController.js";

import {
    registerSchema,
    loginSchema
} from "../validators/authValidator.js";

import {
    validateBody
} from "../middleware/validate.js";

import {
    createAuthRateLimiter
} from "../middleware/rateLimiter.js";

import {
    validateOrigin
} from "../middleware/validateOrigin.js";

import authenticate from
    "../middleware/authenticate.js";

export default function createAuthRouter() {

    const router = Router();

    const registerLimiter =
        createAuthRateLimiter();

    const loginLimiter =
        createAuthRateLimiter();

    // Register a customer account
    router.post(
        "/register",
        validateOrigin,
        registerLimiter,
        validateBody(registerSchema),
        register
    );

    // Log into an existing account
    router.post(
        "/login",
        validateOrigin,
        loginLimiter,
        validateBody(loginSchema),
        login
    );

    // Retrieve authenticated user information
    router.get(
        "/me",
        authenticate,
        getMe
    );

    return router;
}
