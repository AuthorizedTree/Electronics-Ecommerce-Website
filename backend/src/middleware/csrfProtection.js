
import {

    getCsrfConfig,

    SAFE_HTTP_METHODS,

    PROTECTED_HTTP_METHODS

} from "../config/csrf.js";


// Centralized browser-based CSRF protection
export function createCsrfProtection({

    config = getCsrfConfig()

} = {}) {

    return function csrfProtection(
        req,
        res,
        next
    ) {

        const method =
            req.method.toUpperCase();

        // Read-only requests and CORS preflight
        // requests do not require CSRF validation.
        if (
            SAFE_HTTP_METHODS.includes(method)
        ) {

            return next();
        }

        // Reject unsupported methods.
        if (
            !PROTECTED_HTTP_METHODS.includes(method)
        ) {

            res.set(
                "Cache-Control",
                "no-store"
            );

            return res.status(405).json({

                success: false,

                message:
                    "Request method is not allowed."

            });
        }

        const origin =
            req.get("Origin");

        const csrfHeader =
            req.get(config.headerName);

        // Reject missing or untrusted origins
        // and requests without the custom header.
        if (

            origin !== config.trustedOrigin ||

            csrfHeader !== config.headerValue

        ) {

            res.set(
                "Cache-Control",
                "no-store"
            );

            return res.status(403).json({

                success: false,

                message:
                    "Request security validation failed."

            });
        }

        return next();
    };
}
