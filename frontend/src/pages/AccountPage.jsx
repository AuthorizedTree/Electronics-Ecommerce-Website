
import { useState } from "react";

import { Link } from "react-router-dom";

import {
    Cpu,
    UserRound,
    ShieldCheck,
    Monitor,
    ArrowLeft
} from "lucide-react";

import useAuth from "../hooks/useAuth.js";

import ProfileForm from
    "../components/account/ProfileForm.jsx";

import PasswordForm from
    "../components/account/PasswordForm.jsx";

import SessionManager from
    "../components/account/SessionManager.jsx";

import "../styles/account.css";

const ACCOUNT_SECTIONS = [

    {
        id: "profile",
        label: "Personal information",
        Icon: UserRound
    },

    {
        id: "security",
        label: "Security",
        Icon: ShieldCheck
    },

    {
        id: "sessions",
        label: "Sessions",
        Icon: Monitor
    }

];

export default function AccountPage() {

    const {
        user,
        isLoading
    } = useAuth();

    const [activeSection, setActiveSection] =
        useState("profile");

    if (isLoading || !user) {

        return (

            <main className="account-page">

                <p role="status">
                    Loading account...
                </p>

            </main>
        );
    }

    return (

        <main className="account-page">

            <div className="account-container">

                <Link
                    to="/"
                    className="account-brand"
                >

                    <Cpu
                        size={25}
                        aria-hidden="true"
                    />

                    <span>
                        Electronics<span>Hub</span>
                    </span>

                </Link>

                <header className="account-page-header">

                    <div className="account-page-avatar">

                        <UserRound
                            size={36}
                            aria-hidden="true"
                        />

                    </div>

                    <div className="account-page-identity">

                        <h1>My account</h1>

                        <p>
                            Welcome, {user.firstName}.
                            Manage your account and security.
                        </p>

                        <span className="account-page-role">

                            <ShieldCheck
                                size={16}
                                aria-hidden="true"
                            />

                            {user.role}

                        </span>

                    </div>

                </header>

                <nav
                    className="account-navigation"
                    aria-label="Account sections"
                >

                    {ACCOUNT_SECTIONS.map(
                        ({ id, label, Icon }) => (

                            <button
                                key={id}
                                type="button"
                                className={
                                    `account-navigation-button ${
                                        activeSection === id
                                            ? "account-navigation-active"
                                            : ""
                                    }`
                                }
                                aria-pressed={
                                    activeSection === id
                                }
                                onClick={() =>
                                    setActiveSection(id)
                                }
                            >

                                <Icon
                                    size={19}
                                    aria-hidden="true"
                                />

                                {label}

                            </button>
                        )
                    )}

                </nav>

                {activeSection === "profile" && (

                    <ProfileForm
                        key={user.id}
                        user={user}
                    />

                )}

                {activeSection === "security" && (

                    <PasswordForm />

                )}

                {activeSection === "sessions" && (

                    <SessionManager />

                )}

                <div className="account-page-footer">

                    <Link to="/">

                        <ArrowLeft
                            size={17}
                            aria-hidden="true"
                        />

                        Return to homepage

                    </Link>

                </div>

            </div>

        </main>
    );
}
