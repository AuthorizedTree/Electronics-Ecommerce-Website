
import {
    isValidRole
} from "../config/roles.js";

// Create role-based authorization middleware
export function authorize(...allowedRoles) {

    // Reject incorrectly configured middleware
    if (allowedRoles.length === 0) {
        throw new Error(
            "At least one authorized role must be provided."
        );
    }

    if (!allowedRoles.every(isValidRole)) {
        throw new Error(
            "Invalid authorization role configuration."
        );
    }

    const permittedRoles = new Set(allowedRoles);

    return function authorizationMiddleware(
        req,
        res,
        next
    ) {

        res.set("Cache-Control", "no-store");

        // Authentication must happen first
        if (
            !req.user ||
            !req.auth ||
            req.user.id !== req.auth.userId ||
            req.user.isActive !== true
        ) {
            return res.status(401).json({
                success: false,
                message: "Authentication required."
            });
        }

        // Verify that the user's role is recognized
        if (!isValidRole(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

        // Check role permissions
        if (!permittedRoles.has(req.user.role)) {

            return res.status(403).json({
                success: false,
                message: "Access denied."
            });
        }

        // Continue to the protected controller
        return next();
    };
}
