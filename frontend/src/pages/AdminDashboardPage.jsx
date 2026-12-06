
import { Link } from "react-router-dom";

import { ShieldCheck } from "lucide-react";

import useAuth from "../hooks/useAuth.js";

import "../styles/auth.css";

export default function AdminDashboardPage() {

    const { user } = useAuth();

    return (
        <main className="auth-page">

            <section className="auth-card auth-status">

                <div className="account-avatar">

                    <ShieldCheck
                        size={36}
                        aria-hidden="true"
                    />

                </div>

                <h1>Administrator dashboard</h1>

                <p>
                    Welcome, {user.firstName}.
                </p>

                <div className="account-role">
                    {user.role}
                </div>

                <p>
                    You have permission to access
                    administrator resources.
                </p>

                <p>
                    User management, seller approval,
                    platform analytics and product
                    moderation will be added
                    in Phase 7.
                </p>

                <Link
                    to="/account"
                    className="auth-submit auth-link-button"
                >
                    Return to my account
                </Link>

            </section>

        </main>
    );
}
