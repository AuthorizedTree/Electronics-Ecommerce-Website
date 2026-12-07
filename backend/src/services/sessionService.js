
import prisma from "../config/database.js";

import {
    randomUUID
} from "node:crypto";

import {
    getAuthConfig
} from "../config/auth.js";

import {
    generateAccessToken,
    generateRefreshToken,
    hashRefreshToken,
    getRefreshTokenExpiration
} from "../utils/tokens.js";

// Create a new authenticated session
export async function createSession(
    userId,
    {
        db = prisma,
        config = getAuthConfig()
    } = {}
) {

    const sessionId = randomUUID();

    const refreshToken =
        generateRefreshToken();

    const refreshTokenHash =
        hashRefreshToken(refreshToken);

    const expiresAt =
        getRefreshTokenExpiration(config);

    const accessToken =
        generateAccessToken(
            userId,
            sessionId,
            config,
            expiresAt
        );

    const session = await db.session.create({

        data: {
            id: sessionId,
            userId,
            refreshTokenHash,
            expiresAt
        },

        select: {
            id: true,
            userId: true,
            expiresAt: true,
            createdAt: true
        }
    });

    return {
        session,
        accessToken,
        refreshToken
    };
}
