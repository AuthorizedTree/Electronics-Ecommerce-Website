import useRateLimitCountdown
    from "../hooks/useRateLimitCountdown.js";

import RateLimitNotice
    from "../components/auth/RateLimitNotice.jsx";

import { useState } from "react";

import {
    Link,
    Navigate,
    useLocation
} from "react-router-dom";

import {
    getSafeRedirectPath
} from "../utils/authRedirect.js";

import { Cpu } from "lucide-react";

import useAuth from "../hooks/useAuth.js";

import {
    validateLogin
} from "../utils/authValidation.js";

import {
    normalizeApiError
} from "../utils/apiError.js";

import "../styles/auth.css";
import "../styles/account.css";

const INITIAL_FORM = {
    email: "",
    password: ""
};

export default function LoginPage() {

    const {
        login,
        isAuthenticated,
        isAuthenticating,
        isLoading
    } = useAuth();

    const location = useLocation();

    const redirectTo = getSafeRedirectPath(
        location.state?.from
    );

    const [formData, setFormData] =
        useState(INITIAL_FORM);

    const [fieldErrors, setFieldErrors] =
        useState({});

    const [submitError, setSubmitError] =
        useState("");

    const [showPassword, setShowPassword] =
        useState(false);

    const [rateLimitedEmail, setRateLimitedEmail] =
        useState("");

    const {
        isRateLimited,
        formattedCountdown,
        progress,
        startCountdown,
        clearCountdown
    } = useRateLimitCountdown();

    const isLoginRateLimited =

        isRateLimited &&

        formData.email.trim().toLowerCase() ===
            rateLimitedEmail;

    // Update form input values
    function handleChange(event) {

        const { name, value } = event.target;

        setFormData(previous => ({
            ...previous,
            [name]: value
        }));

        // Clear the corresponding field error
        setFieldErrors(previous => {

            const updated = { ...previous };

            delete updated[name];

            return updated;
        });

        setSubmitError("");
    }

    // Submit login credentials
    async function handleSubmit(event) {

        event.preventDefault();

        if (
            isAuthenticating ||
            isLoading ||
            isLoginRateLimited
        ) {
            return;
        }

        setSubmitError("");

        const errors =
            validateLogin(formData);

        setFieldErrors(errors);

        // Stop submission if validation fails
        if (Object.keys(errors).length > 0) {
            return;
        }

        try {

            await login({

                email:
                    formData.email.trim().toLowerCase(),

                password:
                    formData.password

            });

            // Remove credentials from local state
            setFormData(INITIAL_FORM);

            setShowPassword(false);

            clearCountdown();

            setRateLimitedEmail("");

        } catch (error) {

            const normalized =
                normalizeApiError(error);

            if (normalized.status === 401) {

                setSubmitError(
                    "Invalid email or password."
                );

            } else if (normalized.status === 429) {

                const countdownStarted =
                    startCountdown(
                        normalized.retryAfterSeconds
                    );

                if (countdownStarted) {

                    setRateLimitedEmail(
                        formData.email.trim().toLowerCase()
                    );

                    setSubmitError("");

                } else {

                    setSubmitError(
                        normalized.message
                    );
                }

            } else {

                setSubmitError(
                    normalized.message
                );
            }

            setFieldErrors(
                normalized.fieldErrors
            );

            setShowPassword(false);
        }

    }

    // Wait for initial session verification
    if (isLoading) {

        return (
            <main className="auth-page">

                <div className="auth-card">

                    <p role="status">
                        Checking your session...
                    </p>

                </div>

            </main>
        );
    }

    // Redirect authenticated users to the homepage
    if (isAuthenticated) {

        return (
            <Navigate
                to={redirectTo}
                replace
            />
        );
    }

    return (
        <main className="auth-page">

            <section
                className="auth-card auth-login-card"
                aria-labelledby="login-heading"
            >

                <header className="auth-header">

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

                    <h1 id="login-heading">
                        Welcome back
                    </h1>

                    <p>
                        Sign in to your
                        ElectronicsHub account.
                    </p>

                </header>

                {submitError && (

                    <div
                        className="auth-error-banner"
                        role="alert"
                    >
                        {submitError}
                    </div>

                )}

                {isLoginRateLimited && (

                    <RateLimitNotice

                        formattedCountdown={
                            formattedCountdown
                        }

                        progress={progress}

                    />

                )}

                <form
                    className="auth-form"
                    onSubmit={handleSubmit}
                    noValidate
                >

                    {location.state?.passwordChanged && (

                        <div
                            className="account-message account-message-success"
                            role="status"
                        >

                            Password changed successfully.
                            Please sign in with your new password.

                        </div>

                    )}

                    <div className="auth-field">

                        <label htmlFor="email">
                            Email address
                        </label>

                        <input
                            id="email"
                            name="email"
                            type="email"
                            placeholder="you@example.com"
                            autoComplete="email"
                            value={formData.email}
                            onChange={handleChange}
                            disabled={isAuthenticating}
                            aria-invalid={
                                Boolean(fieldErrors.email)
                            }
                            aria-describedby={
                                fieldErrors.email
                                    ? "email-error"
                                    : undefined
                            }
                            required
                        />

                        {fieldErrors.email && (

                            <span
                                id="email-error"
                                className="auth-field-error"
                            >
                                {fieldErrors.email}
                            </span>

                        )}

                    </div>

                    <div className="auth-field">

                        <label htmlFor="password">
                            Password
                        </label>

                        <div className="auth-password-wrapper">

                            <input
                                id="password"
                                name="password"
                                type={
                                    showPassword
                                        ? "text"
                                        : "password"
                                }
                                placeholder="Enter your password"
                                autoComplete="current-password"
                                value={formData.password}
                                onChange={handleChange}
                                disabled={isAuthenticating}
                                aria-invalid={
                                    Boolean(fieldErrors.password)
                                }
                                aria-describedby={
                                    fieldErrors.password
                                        ? "password-error"
                                        : undefined
                                }
                                required
                            />

                            <button
                                type="button"
                                className="auth-password-toggle"
                                onClick={() =>
                                    setShowPassword(
                                        previous => !previous
                                    )
                                }
                                aria-label={
                                    showPassword
                                        ? "Hide password"
                                        : "Show password"
                                }
                                disabled={isAuthenticating}
                            >

                                {showPassword ? "Hide" : "Show"}

                            </button>

                        </div>

                        {fieldErrors.password && (

                            <span
                                id="password-error"
                                className="auth-field-error"
                            >
                                {fieldErrors.password}
                            </span>

                        )}

                    </div>

                    <button
                        type="submit"
                        className="auth-submit"
                        disabled={
                            isAuthenticating ||
                            isLoginRateLimited
                        }
                    >

                        {isAuthenticating ? (

                            <>
                                <span
                                    className="auth-spinner"
                                    aria-hidden="true"
                                />

                                Signing in...
                            </>

                        ) : isLoginRateLimited ? (

                            `Try again in ${formattedCountdown}`

                        ) : (

                            "Sign in"

                        )}

                    </button>

                </form>

                <footer className="auth-footer">

                    <p>
                        Don&apos;t have an account?
                        {" "}

                        <Link to="/register">
                            Create account
                        </Link>
                    </p>

                    <Link to="/">
                        Return to homepage
                    </Link>

                </footer>

            </section>

        </main>
    );
}
