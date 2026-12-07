
import prisma from "../config/database.js";
import { randomBytes } from "node:crypto";

import {
    hashPassword,
    verifyPassword,
    needsPasswordRehash
} from "../utils/password.js";

import {
    createSession
} from "./sessionService.js";

import {
    getAuthConfig
} from "../config/auth.js";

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
// Verify credentials without creating a session
async function verifyLoginCredentials(
    {
        email,
        password
    },
    {
        db = prisma,
        verify = verifyPassword,
        hash = hashPassword,
        needsRehash = needsPasswordRehash,
        getDummyHash = getDummyPasswordHash
    } = {}
) {

    const normalizedEmail =
        email.trim().toLowerCase();

    const user = await db.user.findUnique({

        where: {
            email: normalizedEmail
        },

        select: {
            ...safeUserSelect,
            passwordHash: true
        }

    });

    // Perform password verification even when
    // the account does not exist.
    const passwordHash = user
        ? user.passwordHash
        : await getDummyHash();

    const passwordMatches = await verify(
        password,
        passwordHash
    );

    if (
        !user ||
        !passwordMatches ||
        !user.isActive
    ) {

        throw invalidCredentials();
    }

    // Perform expensive password hashing
    // before entering a database transaction.
    const upgradedHash =
        needsRehash(user.passwordHash)
            ? await hash(password)
            : null;

    return {
        user,
        upgradedHash
    };
}

// Verify user credentials without creating a session
export async function loginUser(
    credentials,
    {
        db = prisma,
        ...dependencies
    } = {}
) {

    const {
        user,
        upgradedHash
    } = await verifyLoginCredentials(
        credentials,
        {
            db,
            ...dependencies
        }
    );

    if (upgradedHash !== null) {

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

        if (result.count !== 1) {

            throw invalidCredentials();
        }
    }

    // Return only approved user properties
    return Object.fromEntries(

        Object.keys(safeUserSelect)
            .filter(key => safeUserSelect[key])
            .map(key => [key, user[key]])

    );
}

// Authenticate and create a session atomically
export async function loginWithSession(
    credentials,
    {
        db = prisma,
        config = getAuthConfig(),
        createAuthenticatedSession = createSession,
        ...dependencies
    } = {}
) {

    // Verify the password outside the transaction
    const {
        user,
        upgradedHash
    } = await verifyLoginCredentials(
        credentials,
        {
            db,
            ...dependencies
        }
    );

    return db.$transaction(

        async transaction => {

            // Lock the user row until the transaction
            // commits or rolls back.
            const lockedUsers =
                await transaction.$queryRaw`
                    SELECT
                        "id",
                        "passwordHash",
                        "isActive"
                    FROM "users"
                    WHERE "id" = ${user.id}::uuid
                    FOR UPDATE
                `;

            const lockedUser = lockedUsers[0];

            // Reject credentials that changed after
            // the original password verification.
            if (
                !lockedUser ||
                !lockedUser.isActive ||
                lockedUser.passwordHash !== user.passwordHash
            ) {

                throw invalidCredentials();
            }

            // Apply password hash upgrades while
            // holding the user-row lock.
            if (upgradedHash !== null) {

                const updated =
                    await transaction.user.updateMany({

                        where: {
                            id: user.id,

                            passwordHash:
                                user.passwordHash,

                            isActive: true
                        },

                        data: {
                            passwordHash:
                                upgradedHash
                        }

                    });

                if (updated.count !== 1) {

                    throw invalidCredentials();
                }
            }

            // Retrieve current public account information
            const safeUser =
                await transaction.user.findUnique({

                    where: {
                        id: user.id
                    },

                    select: safeUserSelect

                });

            if (!safeUser || !safeUser.isActive) {

                throw invalidCredentials();
            }

            // Create the session using the SAME
            // database transaction.
            const sessionResult =
                await createAuthenticatedSession(

                    safeUser.id,

                    {
                        db: transaction,
                        config
                    }

                );

            return {

                user: safeUser,

                session: sessionResult.session,

                accessToken:
                    sessionResult.accessToken,

                refreshToken:
                    sessionResult.refreshToken

            };

        },

        {
            isolationLevel: "ReadCommitted"
        }

    );
}

