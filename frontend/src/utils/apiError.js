import {
    getRetryAfterSeconds
} from "./rateLimit.js";

export function normalizeApiError(error) {

    const fallback = {
        status: null,
        code: "UNKNOWN_ERROR",
        message: "An unexpected error occurred.",
        fieldErrors: {}
    };

    if (!error) {
        return fallback;
    }

    // Handle request timeouts
    if (
        error.code === "ECONNABORTED" ||
        error.code === "ETIMEDOUT"
    ) {
        return {
            status: null,
            code: "TIMEOUT",
            message:
                "The request timed out. Please try again.",
            fieldErrors: {}
        };
    }

    // Handle network errors
    if (
        !error.response &&
        error.code === "ERR_NETWORK"
    ) {
        return {
            status: null,
            code: "NETWORK_ERROR",
            message:
                "Unable to connect to the server. Please check your connection.",
            fieldErrors: {}
        };
    }

    // Handle HTTP response errors
    const status = error.response?.status;

    const data = error.response?.data;

    switch (status) {

        case 400: {

            const fieldErrors =
                Object.create(null);

            if (Array.isArray(data?.errors)) {

                for (const issue of data.errors) {

                    if (
                        typeof issue.field === "string" &&
                        typeof issue.message === "string" &&
                        issue.field.length > 0
                    ) {

                        if (
                            !Object.hasOwn(
                                fieldErrors,
                                issue.field
                            )
                        ) {
                            fieldErrors[issue.field] =
                                issue.message;
                        }
                    }
                }
            }

            return {
                status,
                code: "VALIDATION_ERROR",
                message:
                    "Please check your submitted information.",
                fieldErrors
            };
        }

        case 401:
            return {
                status,
                code: "UNAUTHORIZED",
                message:
                    "Authentication failed or your session has expired.",
                fieldErrors: {}
            };

        case 403:
            return {
                status,
                code: "FORBIDDEN",
                message:
                    "You do not have permission to perform this action.",
                fieldErrors: {}
            };

        case 409:
            return {
                status,
                code: "CONFLICT",
                message:
                    "Unable to complete the request with the supplied information.",
                fieldErrors: {}
            };

        case 429:
            return {
                status,

                code: "RATE_LIMITED",

                message:
                    "Too many attempts. Please try again later.",

                fieldErrors: {},

                retryAfterSeconds:
                    getRetryAfterSeconds(
                        error.response?.headers
                    )
            };

        default:

            if (
                typeof status === "number" &&
                status >= 500
            ) {
                return {
                    status,
                    code: "SERVER_ERROR",
                    message:
                        "The server encountered an error. Please try again later.",
                    fieldErrors: {}
                };
            }

            return {
                ...fallback,
                status: status ?? null
            };
    }
}
