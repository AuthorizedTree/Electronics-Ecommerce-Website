
import prisma from "../config/database.js";
import { randomBytes } from "node:crypto";

import {
    hashPassword,
    verifyPassword,
    needsPasswordRehash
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

// Dummy password hash used for unknown accounts
let dummyHashPromise;

function getDummyPasswordHash() {
    if (!dummyHashPromise) {
        dummyHashPromise = hashPassword(
            randomBytes(32).toString("hex")
        ).catch((error) => {
            dummyHashPromise = undefined;
            throw error;
        });
    }

    return dummyHashPromise;
}

// Generate a generic authentication error
function invalidCredentials() {
    return new AuthError(
        "Invalid email or password.",
        401
    );
}

// Verify user login credentials
export async function loginUser({
    email,
    password
}, {
    db = prisma,
    verify = verifyPassword,
    hash = hashPassword,
    needsRehash = needsPasswordRehash,
    getDummyHash = getDummyPasswordHash
} = {}) {

    const normalizedEmail =
        email.trim().toLowerCase();

    // Retrieve the account and password hash
    const user = await db.user.findUnique({
        where: {
            email: normalizedEmail
        },

        select: {
            ...safeUserSelect,
            passwordHash: true
        }
    });

    // Verify against a dummy hash for unknown accounts
    const passwordHash = user
        ? user.passwordHash
        : await getDummyHash();

    const passwordMatches = await verify(
        password,
        passwordHash
    );

    // Reject invalid credentials and disabled accounts
    if (
        !user ||
        !passwordMatches ||
        !user.isActive
    ) {
        throw invalidCredentials();
    }

    // Upgrade outdated password hashes
    if (needsRehash(user.passwordHash)) {

        const upgradedHash =
            await hash(password);

        const result = await db.user.updateMany({
            where: {
                id: user.id,
                passwordHash: user.passwordHash,
                isActive: true
            },

            data: {
                passwordHash: upgradedHash
            }
        });

        // Reject if the account changed concurrently
        if (result.count !== 1) {
            throw invalidCredentials();
        }
    }

    // Return only approved user properties
    const safeUser = Object.fromEntries(
        Object.keys(safeUserSelect)
            .filter((key) => safeUserSelect[key])
            .map((key) => [key, user[key]])
    );

    return safeUser;
}
