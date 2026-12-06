
import { Link } from "react-router-dom";

import {
    Cpu,
    UserRound,
    ShieldCheck
} from "lucide-react";

import useAuth from "../hooks/useAuth.js";

import "../styles/auth.css";

export default function AccountPage() {

    const {
        user,
        isSeller,
        isAdmin
    } = useAuth();

    return (
        <main className="auth-page">

            <section className="auth-card account-card">

                <header className="auth-header">

                    <div className="auth-brand">

                        <Cpu
                            size={26}
                            aria-hidden="true"
                        />

                        <div>
                            Electronics<span>Hub</span>
                        </div>

                    </div>

                    <div className="account-avatar">

                        <UserRound
                            size={36}
                            aria-hidden="true"
                        />

                    </div>

                    <h1>
                        Welcome, {user.firstName}!
                    </h1>

                    <p>
                        Manage your ElectronicsHub account.
                    </p>

                </header>

                <div className="account-role">

                    <ShieldCheck
                        size={18}
                        aria-hidden="true"
                    />

                    {user.role}

                </div>

                <dl className="account-information">

                    <div>
                        <dt>First name</dt>
                        <dd>{user.firstName}</dd>
                    </div>

                    <div>
                        <dt>Last name</dt>
                        <dd>{user.lastName}</dd>
                    </div>

                    <div>
                        <dt>Email address</dt>
                        <dd>{user.email}</dd>
                    </div>

                    <div>
                        <dt>Account status</dt>

                        <dd className={
                            user.isActive
                                ? "account-active"
                                : "account-inactive"
                        }>
                            {user.isActive ? "Active" : "Inactive"}
                        </dd>
                    </div>

                    <div>
                        <dt>Email verification</dt>

                        <dd className={
                            user.emailVerified
                                ? "account-active"
                                : "account-unverified"
                        }>
                            {user.emailVerified
                                ? "Verified"
                                : "Not verified"}
                        </dd>
                    </div>

                </dl>

                <div className="account-actions">

                    {(isSeller || isAdmin) && (

                        <Link
                            to="/seller/dashboard"
                            className="auth-submit auth-link-button"
                        >
                            Seller dashboard
                        </Link>

                    )}

                    {isAdmin && (

                        <Link
                            to="/admin/dashboard"
                            className="auth-submit auth-link-button"
                        >
                            Administrator dashboard
                        </Link>

                    )}

                </div>

                <footer className="auth-footer">

                    <Link to="/">
                        Return to homepage
                    </Link>

                </footer>

            </section>

        </main>
    );
}
