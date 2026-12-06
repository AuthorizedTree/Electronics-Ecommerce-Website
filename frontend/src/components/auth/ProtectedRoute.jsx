
import {
    Navigate,
    Outlet,
    useLocation
} from "react-router-dom";

import useAuth from "../../hooks/useAuth.js";

import "../../styles/auth.css";

export default function ProtectedRoute({
    allowedRoles = []
}) {

    const {
        user,
        isAuthenticated,
        isLoading
    } = useAuth();

    const location = useLocation();

    // Wait for initial session verification
    if (isLoading) {

        return (
            <main className="auth-page">

                <div className="auth-card auth-status">

                    <span
                        className="auth-spinner auth-spinner-blue"
                        aria-hidden="true"
                    />

                    <p role="status">
                        Checking your session...
                    </p>

                </div>

            </main>
        );
    }

    // Redirect unauthenticated visitors
    if (!isAuthenticated || !user) {

        return (
            <Navigate
                to="/login"
                replace
                state={{
                    from: {
                        pathname: location.pathname,
                        search: location.search,
                        hash: location.hash
                    }
                }}
            />
        );
    }

    // Reject unauthorized account roles
    if (
        allowedRoles.length > 0 &&
        !allowedRoles.includes(user.role)
    ) {

        return (
            <Navigate
                to="/access-denied"
                replace
            />
        );
    }

    // Render the protected child route
    return <Outlet />;
}
