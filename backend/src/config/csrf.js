
export const CSRF_HEADER_NAME =
    "X-CSRF-Protection";

export const CSRF_HEADER_VALUE =
    "1";

export const SAFE_HTTP_METHODS =
    Object.freeze([
        "GET",
        "HEAD",
        "OPTIONS"
    ]);

export const PROTECTED_HTTP_METHODS =
    Object.freeze([
        "POST",
        "PUT",
        "PATCH",
        "DELETE"
    ]);


// Retrieve and validate CSRF configuration
export function getCsrfConfig(
    env = process.env
) {

    const isProduction =
        env.NODE_ENV === "production";

    const trustedOrigin =
        env.FRONTEND_URL ??
        (
            isProduction
                ? undefined
                : "http://localhost:5173"
        );

    if (
        typeof trustedOrigin !== "string" ||
        trustedOrigin.length === 0
    ) {

        throw new Error(
            "FRONTEND_URL must contain a valid frontend origin."
        );
    }

    let parsedOrigin;

    try {

        parsedOrigin =
            new URL(trustedOrigin);

    } catch {

        throw new Error(
            "FRONTEND_URL must contain a valid frontend origin."
        );
    }

    // Accept only canonical HTTP or HTTPS origins.
    // Reject paths, credentials, queries and fragments.
    if (

        !["http:", "https:"].includes(
            parsedOrigin.protocol
        ) ||

        parsedOrigin.origin !== trustedOrigin

    ) {

        throw new Error(
            "FRONTEND_URL must contain an exact HTTP or HTTPS origin."
        );
    }

    // Production origins must use HTTPS.
    if (
        isProduction &&
        parsedOrigin.protocol !== "https:"
    ) {

        throw new Error(
            "Production frontend origins must use HTTPS."
        );
    }

    return Object.freeze({

        trustedOrigin,

        headerName: CSRF_HEADER_NAME,

        headerValue: CSRF_HEADER_VALUE

    });
}
