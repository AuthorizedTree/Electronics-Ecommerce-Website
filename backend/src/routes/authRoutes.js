
import { Router } from "express";

import {
    register
} from "../controllers/authController.js";

import {
    registerSchema
} from "../validators/authValidator.js";

import {
    validateBody
} from "../middleware/validate.js";

import {
    createAuthRateLimiter
} from "../middleware/rateLimiter.js";

export default function createAuthRouter() {

    const router = Router();

    const registerLimiter =
        createAuthRateLimiter();

    router.post(
        "/register",
        registerLimiter,
        validateBody(registerSchema),
        register
    );

    return router;
}
