
import { Link } from "react-router-dom";

import {
    Cpu,
    ShieldAlert
} from "lucide-react";

import "../styles/auth.css";

export default function AccessDeniedPage() {

    return (
        <main className="auth-page">

            <section
                className="auth-card auth-status"
                aria-labelledby="access-denied-heading"
            >

                <div className="auth-brand">

                    <Cpu
                        size={26}
                        strokeWidth={2}
                        aria-hidden="true"
                    />

                    <div>
                        Electronics<span>Hub</span>
                    </div>

                </div>

                <div className="auth-denied-icon">

                    <ShieldAlert
                        size={42}
                        strokeWidth={1.8}
                        aria-hidden="true"
                    />

                </div>

                <span className="auth-status-code">
                    403
                </span>

                <h1 id="access-denied-heading">
                    Access denied
                </h1>

                <p>
                    You do not have permission
                    to access this page.
                </p>

                <p>
                    If you believe this is an error,
                    contact an ElectronicsHub
                    administrator.
                </p>

                <Link
                    to="/"
                    className="auth-submit auth-link-button"
                >
                    Return to homepage
                </Link>

                <footer className="auth-footer">

                    <Link to="/account">
                        Go to my account
                    </Link>

                </footer>

            </section>

        </main>
    );
}
