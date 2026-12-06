
import "dotenv/config";

function readPositiveInteger(value, fallback) {
    const number = Number(value ?? fallback);

    if (
        !Number.isSafeInteger(number) ||
        number <= 0
    ) {
        throw new Error(
            "Invalid authentication configuration."
        );
    }

    return number;
}

export function getAuthConfig(env = process.env) {

    const jwtSecret = env.JWT_ACCESS_SECRET;

    if (
        typeof jwtSecret !== "string" ||
        !/^[a-fA-F0-9]{128}$/.test(jwtSecret)
    ) {
        throw new Error(
            "JWT_ACCESS_SECRET must contain 128 hexadecimal characters."
        );
    }

    const expiration =
        env.JWT_ACCESS_EXPIRES_IN ?? "15m";

    const match = /^([1-9]\d*)m$/.exec(expiration);

    if (!match) {
        throw new Error(
            "Invalid JWT_ACCESS_EXPIRES_IN configuration."
        );
    }

    const accessTokenMinutes =
        readPositiveInteger(match[1], 15);

    const refreshTokenDays =
        readPositiveInteger(
            env.REFRESH_TOKEN_EXPIRES_IN_DAYS,
            7
        );

    if (
        accessTokenMinutes > 15 ||
        refreshTokenDays > 7
    ) {
        throw new Error(
            "Authentication expiration exceeds the allowed limit."
        );
    }

    const isProduction =
        env.NODE_ENV === "production";

    const secureValue =
        env.COOKIE_SECURE ??
        String(isProduction);

    if (!["true", "false"].includes(secureValue)) {
        throw new Error(
            "Invalid COOKIE_SECURE configuration."
        );
    }

    const secure = secureValue === "true";

    const sameSite =
        env.COOKIE_SAME_SITE ?? "strict";

    if (!["strict", "lax"].includes(sameSite)) {
        throw new Error(
            "Invalid COOKIE_SAME_SITE configuration."
        );
    }

    if (isProduction && !secure) {
        throw new Error(
            "Production authentication requires secure cookies."
        );
    }

    return Object.freeze({
        jwtSecret: Buffer.from(jwtSecret, "hex"),

        issuer:
            env.JWT_ISSUER ?? "electronicshub-api",

        audience:
            env.JWT_AUDIENCE ?? "electronicshub-web",

        accessTokenSeconds:
            accessTokenMinutes * 60,

        accessTokenMaxAge:
            accessTokenMinutes * 60 * 1000,

        refreshTokenMaxAge:
            refreshTokenDays * 24 * 60 * 60 * 1000,

        secure,
        sameSite
    });
}
