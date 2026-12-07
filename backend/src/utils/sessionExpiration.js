
// Calculate how much time remains in an existing session
export function getRemainingSessionLifetime(
    expiresAt,
    now = Date.now()
) {

    if (
        !(expiresAt instanceof Date) ||
        !Number.isFinite(expiresAt.getTime())
    ) {
        throw new TypeError(
            "Invalid session expiration date."
        );
    }

    if (!Number.isFinite(now)) {

        throw new TypeError(
            "Invalid current timestamp."
        );
    }

    return Math.max(
        0,
        expiresAt.getTime() - now
    );
}


// Restrict credential lifetimes to the remaining session
export function getSessionCredentialLifetimes(
    expiresAt,
    config,
    now = Date.now()
) {

    const remainingLifetime =
        getRemainingSessionLifetime(
            expiresAt,
            now
        );

    const {
        accessTokenMaxAge,
        refreshTokenMaxAge
    } = config;

    if (
        !Number.isFinite(accessTokenMaxAge) ||
        accessTokenMaxAge <= 0 ||
        !Number.isFinite(refreshTokenMaxAge) ||
        refreshTokenMaxAge <= 0
    ) {

        throw new TypeError(
            "Invalid authentication lifetime configuration."
        );
    }

    const accessMaxAge = Math.min(
        remainingLifetime,
        accessTokenMaxAge
    );

    const refreshMaxAge = Math.min(
        remainingLifetime,
        refreshTokenMaxAge
    );

    return {
        remainingLifetime,

        accessMaxAge,

        refreshMaxAge,

        accessExpiresInSeconds:
            Math.floor(accessMaxAge / 1000)
    };
}
