
import {
    getCsrfConfig
} from "../config/csrf.js";


export function validateOrigin(
    req,
    res,
    next
) {

    const { trustedOrigin } =
        getCsrfConfig();

    const origin =
        req.get("Origin");

    if (origin !== trustedOrigin) {

        res.set(
            "Cache-Control",
            "no-store"
        );

        return res.status(403).json({

            success: false,

            message:
                "Request origin is not allowed."

        });
    }

    return next();
}
