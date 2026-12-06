
import rateLimit from "express-rate-limit";

function readPositiveInteger(value, fallback) {
    if (value === undefined || value === "") {
        return fallback;
    }

    const number = Number(value);

    if (
        !Number.isSafeInteger(number) ||
        number <= 0
    ) {
        throw new Error(
            "Invalid authentication rate limit configuration."
        );
    }

    return number;
}

export function createAuthRateLimiter() {

    const windowMs = readPositiveInteger(
        process.env.AUTH_RATE_LIMIT_WINDOW_MS,
        15 * 60 * 1000
    );

    const limit = readPositiveInteger(
        process.env.AUTH_RATE_LIMIT_MAX,
        10
    );

    return rateLimit({
        windowMs,
        limit,

        standardHeaders: "draft-8",
        legacyHeaders: false,

        message: {
            success: false,
            message:
                "Too many authentication attempts. Please try again later."
        }
    });
}
