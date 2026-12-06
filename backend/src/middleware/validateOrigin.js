
export function validateOrigin(req, res, next) {

    const trustedOrigin =
        process.env.FRONTEND_URL ??
        "http://localhost:5173";

    const origin = req.get("Origin");

    if (origin !== trustedOrigin) {

        return res.status(403).json({
            success: false,
            message: "Request origin is not allowed."
        });
    }

    next();
}
