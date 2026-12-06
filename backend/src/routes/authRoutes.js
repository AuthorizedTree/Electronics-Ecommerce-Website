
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

import {
    validateOrigin
} from "../middleware/validateOrigin.js";

export default function createAuthRouter() {

    const router = Router();

    const registerLimiter =
        createAuthRateLimiter();

    const loginLimiter =
        createAuthRateLimiter();

    router.post(
        "/register",
        validateOrigin,
        registerLimiter,
        validateBody(registerSchema),
        register
    );

    router.post(
        "/login",
        validateOrigin,
        loginLimiter,
        validateBody(loginSchema),
        login
    );

    return router;
}
