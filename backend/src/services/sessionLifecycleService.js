
import prisma from "../config/database.js";

import {
    generateAccessToken,
    generateRefreshToken,
    hashRefreshToken,
    verifyAccessToken
} from "../utils/tokens.js";

import {
    getAuthConfig
} from "../config/auth.js";

function createRefreshRejection() {

    const error = new Error(
        "Invalid or expired session."
    );

    error.status = 401;
    error.statusCode = 401;

    return error;
}

async function detectRefreshTokenReuse(
    transaction,
    tokenHash
) {

    const consumedToken =
        await transaction.refreshTokenHistory.findUnique({

            where: {
                tokenHash
            },

            select: {
                sessionId: true
            }

        });

    // The token has never been recorded as consumed
    if (!consumedToken) {
        return false;
    }

    // Revoke the session associated with the consumed token
    await transaction.session.updateMany({

        where: {
            id: consumedToken.sessionId,

            revokedAt: null
        },

        data: {
            revokedAt: new Date()
        }

    });

    return true;
}


function unauthorized() {

    const error = new Error(
        "Your session is invalid or has expired."
    );

    error.status = 401;
    error.statusCode = 401;

    return error;
}

// Renew an existing authenticated session
// Rotate refresh tokens and detect previously consumed tokens
export async function refreshSession(
    refreshToken,
    {
        db = prisma,
        config = getAuthConfig()
    } = {}
) {

    // Validate the supplied refresh token
    if (
        typeof refreshToken !== "string" ||
        !/^[a-f0-9]{128}$/.test(refreshToken)
    ) {

        throw createRefreshRejection();
    }

    const tokenHash =
        hashRefreshToken(refreshToken);

    // Execute the entire rotation atomically
    const result = await db.$transaction(

        async transaction => {

            // Locate the current refresh token
            const session =
                await transaction.session.findUnique({

                    where: {
                        refreshTokenHash: tokenHash
                    },

                    select: {

                        id: true,
                        userId: true,
                        createdAt: true,
                        expiresAt: true,
                        revokedAt: true,

                        user: {
                            select: {
                                isActive: true
                            }
                        }

                    }

                });

            // Token may have already been consumed
            if (!session) {

                const reuseDetected =
                    await detectRefreshTokenReuse(
                        transaction,
                        tokenHash
                    );

                return {

                    success: false,

                    reuseDetected

                };
            }

            // Reject unavailable sessions
            if (
                session.revokedAt !== null ||
                session.expiresAt <= new Date() ||
                !session.user?.isActive
            ) {

                return {
                    success: false,
                    reuseDetected: false
                };
            }

            // Generate replacement credentials
            const newRefreshToken =
                generateRefreshToken();

            const newRefreshTokenHash =
                hashRefreshToken(newRefreshToken);

            const newAccessToken =
                generateAccessToken(
                    session.userId,
                    session.id,
                    config,
                    session.expiresAt
                );

            // Atomically replace the current token
            const updated =
                await transaction.session.updateMany({

                    where: {

                        id: session.id,

                        refreshTokenHash: tokenHash,

                        revokedAt: null,

                        expiresAt: {
                            gt: new Date()
                        },

                        user: {
                            isActive: true
                        }

                    },

                    data: {

                        refreshTokenHash:
                            newRefreshTokenHash

                    }

                });

            // Another request may have rotated the token
            // while this transaction was running
            if (updated.count !== 1) {

                const reuseDetected =
                    await detectRefreshTokenReuse(
                        transaction,
                        tokenHash
                    );

                return {

                    success: false,

                    reuseDetected

                };
            }

            // Record the previously consumed token
            await transaction.refreshTokenHistory.create({

                data: {

                    sessionId: session.id,

                    tokenHash,

                    usedAt: new Date()

                }

            });

            return {

                success: true,

                session: {

                    id: session.id,

                    userId: session.userId,

                    createdAt: session.createdAt,

                    expiresAt: session.expiresAt

                },

                accessToken: newAccessToken,

                refreshToken: newRefreshToken

            };

        },

        {
            isolationLevel: "ReadCommitted"
        }

    );

    // Throw only AFTER the transaction has committed.
    // Otherwise, reuse-triggered revocation would roll back.
    if (!result.success) {

        throw createRefreshRejection();
    }

    return {

        session: result.session,

        accessToken: result.accessToken,

        refreshToken: result.refreshToken

    };
}


// Revoke the current authenticated session
export async function revokeSession(
    { refreshToken, accessToken },
    {
        db = prisma,
        config = getAuthConfig()
    } = {}
) {

    // Prefer a valid signed access token when available
    let claims = null;

    if (typeof accessToken === "string") {

        try {
            claims = verifyAccessToken(
                accessToken,
                config
            );
        } catch {
            // An expired token must not prevent logout
        }
    }

    if (claims?.sid && claims?.sub) {

        await db.session.updateMany({
            where: {
                id: claims.sid,
                userId: claims.sub,
                revokedAt: null
            },
            data: {
                revokedAt: new Date()
            }
        });

        return;
    }

    // Fall back to the refresh token when the
    // access token has expired
    if (
        typeof refreshToken === "string" &&
        refreshToken.length > 0 &&
        refreshToken.length <= 512
    ) {

        await db.session.updateMany({
            where: {
                refreshTokenHash:
                    hashRefreshToken(refreshToken),

                revokedAt: null
            },
            data: {
                revokedAt: new Date()
            }
        });
    }
}
