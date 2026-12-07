
import {
    describe,
    it,
    expect
} from "vitest";

import {
    normalizeApiError
} from "../../utils/apiError.js";

describe("API Error Normalization", () => {

    it("handles validation errors", () => {

        const error = {
            response: {
                status: 400,
                data: {
                    errors: [
                        {
                            field: "email",
                            message: "Invalid email address."
                        }
                    ]
                }
            }
        };

        const result =
            normalizeApiError(error);

        expect(result.code).toBe(
            "VALIDATION_ERROR"
        );

        expect(result.status).toBe(400);

        expect(result.fieldErrors.email).toBe(
            "Invalid email address."
        );
    });

    it("preserves the first error for each field", () => {

        const result = normalizeApiError({
            response: {
                status: 400,
                data: {
                    errors: [
                        {
                            field: "password",
                            message: "First error."
                        },
                        {
                            field: "password",
                            message: "Second error."
                        }
                    ]
                }
            }
        });

        expect(result.fieldErrors.password).toBe(
            "First error."
        );
    });

    it("handles validation errors without field details", () => {

        const result = normalizeApiError({
            response: {
                status: 400
            }
        });

        expect(result.code).toBe(
            "VALIDATION_ERROR"
        );

        expect(
            Object.keys(result.fieldErrors)
        ).toHaveLength(0);
    });

    it("handles unauthorized responses", () => {

        const result = normalizeApiError({
            response: {
                status: 401
            }
        });

        expect(result.code).toBe(
            "UNAUTHORIZED"
        );
    });

    it("handles forbidden responses", () => {

        const result = normalizeApiError({
            response: {
                status: 403
            }
        });

        expect(result.code).toBe(
            "FORBIDDEN"
        );
    });

    it("handles account conflicts", () => {

        const result = normalizeApiError({
            response: {
                status: 409
            }
        });

        expect(result.code).toBe(
            "CONFLICT"
        );
    });

    it("handles rate limiting", () => {

        const result = normalizeApiError({
            response: {
                status: 429
            }
        });

        expect(result.code).toBe(
            "RATE_LIMITED"
        );
    });

    it("handles internal server errors", () => {

        const result = normalizeApiError({
            response: {
                status: 500
            }
        });

        expect(result.code).toBe(
            "SERVER_ERROR"
        );
    });

    it("handles unavailable servers", () => {

        const result = normalizeApiError({
            response: {
                status: 503
            }
        });

        expect(result.code).toBe(
            "SERVER_ERROR"
        );
    });

    it("handles network failures", () => {

        const result = normalizeApiError({
            code: "ERR_NETWORK"
        });

        expect(result.code).toBe(
            "NETWORK_ERROR"
        );

        expect(result.status).toBeNull();
    });

    it("handles Axios timeout errors", () => {

        const result = normalizeApiError({
            code: "ECONNABORTED"
        });

        expect(result.code).toBe(
            "TIMEOUT"
        );
    });

    it("handles alternative timeout errors", () => {

        const result = normalizeApiError({
            code: "ETIMEDOUT"
        });

        expect(result.code).toBe(
            "TIMEOUT"
        );
    });

    it("handles unknown errors", () => {

        const result = normalizeApiError(
            new Error("Unknown error")
        );

        expect(result.code).toBe(
            "UNKNOWN_ERROR"
        );
    });

    it("handles missing error objects", () => {

        const result = normalizeApiError(null);

        expect(result.code).toBe(
            "UNKNOWN_ERROR"
        );
    });

    it("does not expose internal server messages", () => {

        const result = normalizeApiError({
            response: {
                status: 500,
                data: {
                    message:
                        "Internal database connection information"
                }
            }
        });

        expect(result.message).not.toContain(
            "database connection information"
        );

        expect(result.code).toBe(
            "SERVER_ERROR"
        );
    });

    it("preserves unrecognized HTTP status codes", () => {

        const result = normalizeApiError({
            response: {
                status: 404
            }
        });

        expect(result.status).toBe(404);

        expect(result.code).toBe(
            "UNKNOWN_ERROR"
        );
    });
});

describe("Rate Limiting Error Normalization", () => {

    it("extracts the Retry-After waiting period", () => {

        const result = normalizeApiError({

            response: {

                status: 429,

                headers: {

                    "retry-after": "900"

                }
            }
        });

        expect(result.code)
            .toBe("RATE_LIMITED");

        expect(result.retryAfterSeconds)
            .toBe(900);
    });


    it("handles missing Retry-After headers", () => {

        const result = normalizeApiError({

            response: {

                status: 429

            }
        });

        expect(result.retryAfterSeconds)
            .toBeNull();
    });


    it("handles malformed Retry-After headers", () => {

        const result = normalizeApiError({

            response: {

                status: 429,

                headers: {

                    "retry-after": "invalid"

                }
            }
        });

        expect(result.retryAfterSeconds)
            .toBeNull();
    });


    it("preserves a zero-second waiting period", () => {

        const result = normalizeApiError({

            response: {

                status: 429,

                headers: {

                    "retry-after": "0"

                }
            }
        });

        expect(result.retryAfterSeconds)
            .toBe(0);
    });


    it("does not trust arbitrary server error messages", () => {

        const result = normalizeApiError({

            response: {

                status: 429,

                headers: {

                    "retry-after": "60"

                },

                data: {

                    message:
                        "Unexpected internal information"

                }
            }
        });

        expect(result.message)
            .toBe(
                "Too many attempts. Please try again later."
            );

        expect(result.retryAfterSeconds)
            .toBe(60);
    });

});
