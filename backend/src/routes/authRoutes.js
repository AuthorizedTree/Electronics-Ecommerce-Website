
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
    validateOrigin
} from "../middleware/validateOrigin.js";

import {
    loginIpLimiter,
    loginAccountIpLimiter,
    loginAccountLimiter,
    registrationLimiter
} from "../middleware/rateLimiters.js";

import authenticate from
    "../middleware/authenticate.js";


export default function createAuthRouter() {

    const router = Router();

    // Register a customer account
    router.post(
        "/register",

        validateOrigin,

        registrationLimiter,

        validateBody(registerSchema),

        register
    );

    // Log into an existing account
    router.post(
        "/login",

        validateOrigin,

        loginIpLimiter,

        validateBody(loginSchema),

        loginAccountIpLimiter,

        loginAccountLimiter,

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
