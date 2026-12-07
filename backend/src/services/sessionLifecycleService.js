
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

function unauthorized() {

    const error = new Error(
        "Your session is invalid or has expired."
    );

    error.status = 401;
    error.statusCode = 401;

    return error;
}

// Renew an existing authenticated session
export async function refreshSession(
    refreshToken,
    {
        db = prisma,
        config = getAuthConfig()
    } = {}
) {

    if (
        typeof refreshToken !== "string" ||
        !refreshToken ||
        refreshToken.length > 512
    ) {
        throw unauthorized();
    }

    const currentHash =
        hashRefreshToken(refreshToken);

    const session = await db.session.findUnique({
        where: {
            refreshTokenHash: currentHash
        },
        include: {
            user: true
        }
    });

    const now = new Date();

    // Validate the session and account
    if (
        !session ||
        session.revokedAt ||
        session.expiresAt <= now ||
        !session.user?.isActive
    ) {
        throw unauthorized();
    }

    // Generate replacement credentials
    const newRefreshToken =
        generateRefreshToken();

    const newRefreshTokenHash =
        hashRefreshToken(newRefreshToken);

    const accessToken = generateAccessToken(
        session.userId,
        session.id,
        config
    );

    // Atomically replace the previous refresh token
    const result = await db.session.updateMany({
        where: {
            id: session.id,
            refreshTokenHash: currentHash,
            revokedAt: null,
            expiresAt: {
                gt: new Date()
            },
            user: {
                is: {
                    isActive: true
                }
            }
        },
        data: {
            refreshTokenHash:
                newRefreshTokenHash
        }
    });

    // Another request may have already rotated
    // or revoked this session
    if (result.count !== 1) {
        throw unauthorized();
    }

    return {
        accessToken,
        refreshToken: newRefreshToken,

        session: {
            id: session.id,
            expiresAt: session.expiresAt
        }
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
