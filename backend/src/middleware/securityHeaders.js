
import helmet from "helmet";

import {
    getSecurityConfig
} from "../config/security.js";


// Create configurable security middleware
export function createSecurityHeaders({

    env = process.env

} = {}) {

    const helmetMiddleware =
        helmet(getSecurityConfig(env));

    return function securityHeaders(
        req,
        res,
        next
    ) {

        // Restrict unnecessary browser capabilities
        res.setHeader(

            "Permissions-Policy",

            [
                "camera=()",
                "microphone=()",
                "geolocation=()",
                "payment=()",
                "usb=()"
            ].join(", ")

        );

        return helmetMiddleware(
            req,
            res,
            next
        );

    };
}
