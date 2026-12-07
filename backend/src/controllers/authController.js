

import {
    setAuthCookies
} from "../utils/cookies.js";

import {
    getAuthConfig
} from "../config/auth.js";

import {
    registerUser,
    loginWithSession,
    AuthError
} from "../services/authService.js";

export async function register(req, res) {

    try {

        const user = await registerUser(
            req.validatedBody
        );

        return res.status(201).json({
            success: true,
            message: "Account created successfully.",
            data: {
                user
            }
        });

    } catch (error) {

        if (error instanceof AuthError) {
            return res.status(error.statusCode).json({
                success: false,
                message: error.message
            });
        }

        // Do not log passwords, request bodies,
        // database credentials or password hashes.
        console.error("Registration failed:", {
            name: error.name,
            code: error.code
        });

        return res.status(500).json({
            success: false,
            message: "Unable to create account."
        });
    }
}



export async function login(req, res) {

    res.set("Cache-Control", "no-store");

    try {

        const config = getAuthConfig();

        // Verify credentials and create a session
        // using transactional concurrency protection.
        const {

            user,

            session,

            accessToken,

            refreshToken

        } = await loginWithSession(

            req.validatedBody,

            { config }

        );

        // The transaction has committed successfully.
        // Authentication cookies can now be issued.
        setAuthCookies(

            res,

            {
                accessToken,
                refreshToken
            },

            config,

            session.expiresAt

        );

        return res.status(200).json({

            success: true,

            message: "Login successful.",

            data: {

                user,

                session: {

                    id: session.id,

                    expiresAt:
                        session.expiresAt

                }

            }

        });

    } catch (error) {

        if (error instanceof AuthError) {

            return res.status(
                error.statusCode
            ).json({

                success: false,

                message: error.message

            });
        }

        // Handle a session expiring before cookies
        // can be issued.
        if (error.statusCode === 401) {

            return res.status(401).json({

                success: false,

                message: "Invalid or expired session."

            });
        }

        console.error("Login failed:", {

            name: error.name,

            code: error.code

        });

        return res.status(500).json({

            success: false,

            message: "Unable to process login."

        });
    }
}


// Retrieve the currently authenticated user
export function getMe(req, res) {

    res.set("Cache-Control", "no-store");

    if (!req.user) {

        return res.status(401).json({
            success: false,
            message: "Authentication required."
        });
    }

    return res.status(200).json({
        success: true,

        data: {
            user: req.user
        }
    });
}

