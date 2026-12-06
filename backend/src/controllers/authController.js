
import {
    registerUser,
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
