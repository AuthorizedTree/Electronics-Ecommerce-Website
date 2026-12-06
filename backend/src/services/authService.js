
import prisma from "../config/database.js";

import {
    hashPassword
} from "../utils/password.js";

// Explicitly select information safe for API responses
const safeUserSelect = Object.freeze({
    id: true,
    firstName: true,
    lastName: true,
    email: true,
    role: true,
    isActive: true,
    emailVerified: true,
    createdAt: true,
    updatedAt: true
});

// Custom authentication error
export class AuthError extends Error {
    constructor(message, statusCode) {
        super(message);

        this.name = "AuthError";
        this.statusCode = statusCode;
    }
}

// Register a new customer
export async function registerUser({
    firstName,
    lastName,
    email,
    password
}, {
    db = prisma,
    hash = hashPassword
} = {}) {
    const normalizedEmail =
        email.trim().toLowerCase();

    // Generate the password hash
    const passwordHash = await hash(password);

    try {
        // Create the user account
        const user = await db.user.create({
            data: {
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                email: normalizedEmail,
                passwordHash,

                // Public registration cannot grant
                // seller or administrator privileges
                role: "CUSTOMER",

                isActive: true,
                emailVerified: false
            },

            select: safeUserSelect
        });

        return user;

    } catch (error) {

        // Handle database uniqueness violations
        if (error.code === "P2002") {
            throw new AuthError(
                "Unable to create an account with the supplied information.",
                409
            );
        }

        throw error;
    }
}
