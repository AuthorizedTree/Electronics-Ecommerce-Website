
import prisma from "../config/database.js";

import {
    getAuthConfig
} from "../config/auth.js";

import {
    verifyAccessToken
} from "../utils/tokens.js";

import {
    ACCESS_COOKIE_NAME
} from "../utils/cookies.js";

// Return a generic authentication error
function unauthorized(res) {

    return res.status(401).json({
        success: false,
        message: "Authentication required."
    });
}

// Create reusable authentication middleware
export function createAuthenticate({
    db = prisma,
    verify = verifyAccessToken,
    config
} = {}) {

    return async function authenticate(
        req,
        res,
        next
    ) {

        // Prevent caching authenticated responses
        res.set("Cache-Control", "no-store");

        try {

            // Extract the access token
            const token =
                req.cookies?.[ACCESS_COOKIE_NAME];

            if (
                typeof token !== "string" ||
                token.length === 0
            ) {
                return unauthorized(res);
            }

            const authConfig =
                config ?? getAuthConfig();

            // Verify JWT signature and claims
            let payload;

            try {

                payload = verify(
                    token,
                    authConfig
                );

            } catch {

                return unauthorized(res);
            }

            // Retrieve the associated session
            const session =
                await db.session.findUnique({

                    where: {
                        id: payload.sid
                    },

                    select: {
                        id: true,
                        userId: true,
                        expiresAt: true,
                        revokedAt: true,

                        user: {
                            select: {
                                id: true,
                                firstName: true,
                                lastName: true,
                                email: true,
                                role: true,
                                isActive: true,
                                emailVerified: true,
                                createdAt: true,
                                updatedAt: true
                            }
                        }
                    }
                });

            // Reject nonexistent sessions
            if (!session) {
                return unauthorized(res);
            }

            // Verify session ownership
            if (session.userId !== payload.sub) {
                return unauthorized(res);
            }

            // Reject revoked sessions
            if (session.revokedAt !== null) {
                return unauthorized(res);
            }

            // Reject expired sessions
            if (session.expiresAt <= new Date()) {
                return unauthorized(res);
            }

            // Verify the associated user account
            if (
                !session.user ||
                session.user.id !== payload.sub ||
                !session.user.isActive
            ) {
                return unauthorized(res);
            }

            // Attach approved user information
            req.user = session.user;

            // Attach authentication metadata
            req.auth = {
                userId: session.userId,
                sessionId: session.id
            };

            // Continue to the protected controller
            return next();

        } catch (error) {

            // Forward unexpected server errors
            return next(error);
        }
    };
}

// Default authentication middleware
const authenticate = createAuthenticate();

export default authenticate;
