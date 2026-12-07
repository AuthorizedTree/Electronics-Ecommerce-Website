
import prisma from "../config/database.js";

import {
    updateProfileSchema,
    changePasswordSchema,
    sessionIdSchema
} from "../validators/userValidator.js";

import {
    hashPassword,
    verifyPassword
} from "../utils/password.js";

// Explicitly select safe account information
const PUBLIC_USER_SELECT = {

    id: true,
    firstName: true,
    lastName: true,
    email: true,
    role: true,
    isActive: true,
    emailVerified: true,
    createdAt: true,
    updatedAt: true

};

function createUserError(message, statusCode) {

    const error = new Error(message);

    error.status = statusCode;
    error.statusCode = statusCode;

    return error;
}

// Retrieve the authenticated user's profile
export async function getUserProfile(

    userId,

    { db = prisma } = {}

) {

    const user = await db.user.findUnique({

        where: {
            id: userId
        },

        select: PUBLIC_USER_SELECT

    });

    if (!user || !user.isActive) {

        throw createUserError(
            "Account is unavailable.",
            401
        );
    }

    return user;
}

// Update the authenticated user's personal information
export async function updateUserProfile(

    userId,

    values,

    { db = prisma } = {}

) {

    const profile =
        updateProfileSchema.parse(values);

    try {

        return await db.user.update({

            where: {
                id: userId,
                isActive: true
            },

            data: {

                firstName: profile.firstName,

                lastName: profile.lastName

            },

            select: PUBLIC_USER_SELECT

        });

    } catch (error) {

        if (error.code === "P2025") {

            throw createUserError(
                "Account is unavailable.",
                401
            );
        }

        throw error;
    }
}

// Change the authenticated user's password
export async function changeUserPassword(
    userId,
    values,
    {
        db = prisma,
        hash = hashPassword,
        verify = verifyPassword
    } = {}
) {

    const {
        currentPassword,
        newPassword
    } = changePasswordSchema.parse(values);

    // Retrieve the current password hash
    const user = await db.user.findUnique({

        where: {
            id: userId
        },

        select: {
            id: true,
            passwordHash: true,
            isActive: true
        }

    });

    // Verify that the account is available
    if (!user || !user.isActive) {

        throw createUserError(
            "Account is unavailable.",
            401
        );
    }

    // Verify the current password
    const passwordMatches = await verify(
        currentPassword,
        user.passwordHash
    );

    if (!passwordMatches) {

        throw createUserError(
            "Current password is incorrect.",
            400
        );
    }

    // Generate a new Argon2id password hash
    const newPasswordHash =
        await hash(newPassword);

    // Update the password and revoke existing
    // sessions within one database transaction
    return db.$transaction(async transaction => {

        const updated = await transaction.user.updateMany({

            where: {
                id: userId,
                isActive: true,
                passwordHash: user.passwordHash
            },

            data: {
                passwordHash: newPasswordHash
            }

        });

        // Prevent concurrent password changes
        // from overwriting one another
        if (updated.count !== 1) {

            throw createUserError(
                "Account credentials changed. Please try again.",
                409
            );
        }

        const revoked = await transaction.session.updateMany({

            where: {
                userId,
                revokedAt: null
            },

            data: {
                revokedAt: new Date()
            }

        });

        return {
            passwordChanged: true,
            revokedSessions: revoked.count
        };

    });
}

// Retrieve the authenticated user's active sessions
export async function getUserSessions(
    userId,
    currentSessionId,
    { db = prisma } = {}
) {

    const sessions = await db.session.findMany({

        where: {
            userId,
            revokedAt: null,

            expiresAt: {
                gt: new Date()
            }
        },

        select: {
            id: true,
            createdAt: true,
            updatedAt: true,
            expiresAt: true
        },

        orderBy: {
            createdAt: "desc"
        }

    });

    return sessions.map(session => ({

        ...session,

        isCurrent:
            session.id === currentSessionId

    }));
}

// Revoke a specific session owned by the user
export async function revokeUserSession(
    userId,
    sessionId,
    currentSessionId,
    { db = prisma } = {}
) {

    const validatedSessionId =
        sessionIdSchema.parse(sessionId);

    // Use normal logout for the current session
    if (validatedSessionId === currentSessionId) {

        throw createUserError(
            "Use Sign out to end your current session.",
            400
        );
    }

    const result = await db.session.updateMany({

        where: {
            id: validatedSessionId,
            userId,
            revokedAt: null,

            expiresAt: {
                gt: new Date()
            }
        },

        data: {
            revokedAt: new Date()
        }

    });

    if (result.count !== 1) {

        throw createUserError(
            "Active session not found.",
            404
        );
    }

    return {
        revoked: true,
        sessionId: validatedSessionId
    };
}

// Revoke every session except the current session
export async function revokeOtherSessions(
    userId,
    currentSessionId,
    { db = prisma } = {}
) {

    const validatedSessionId =
        sessionIdSchema.parse(currentSessionId);

    const result = await db.session.updateMany({

        where: {
            userId,

            id: {
                not: validatedSessionId
            },

            revokedAt: null,

            expiresAt: {
                gt: new Date()
            }
        },

        data: {
            revokedAt: new Date()
        }

    });

    return {
        revokedSessions: result.count
    };
}
