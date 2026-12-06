
import { Link } from "react-router-dom";

import { Store } from "lucide-react";

import useAuth from "../hooks/useAuth.js";

import "../styles/auth.css";

export default function SellerDashboardPage() {

    const { user } = useAuth();

    return (
        <main className="auth-page">

            <section className="auth-card auth-status">

                <div className="account-avatar">

                    <Store
                        size={36}
                        aria-hidden="true"
                    />

                </div>

                <h1>Seller dashboard</h1>

                <p>
                    Welcome, {user.firstName}.
                </p>

                <div className="account-role">
                    {user.role}
                </div>

                <p>
                    You have permission to access
                    seller resources.
                </p>

                <p>
                    Product management, inventory,
                    sales analytics and order
                    management will be added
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
