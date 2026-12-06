
import { Router } from "express";

import {
    register,
    login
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

export default function createAuthRouter() {

    const router = Router();

    // Separate rate limits for registration and login
    const registerLimiter =
        createAuthRateLimiter();

    const loginLimiter =
        createAuthRateLimiter();

    // Register a new customer
    router.post(
        "/register",
        registerLimiter,
        validateBody(registerSchema),
        register
    );

    // Verify login credentials
    router.post(
        "/login",
        loginLimiter,
        validateBody(loginSchema),
        login
    );

    return router;
}
