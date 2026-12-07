import useRateLimitCountdown
    from "../hooks/useRateLimitCountdown.js";

import RateLimitNotice
    from "../components/auth/RateLimitNotice.jsx";

import { Cpu } from "lucide-react";

import { useState } from "react";
import { Link } from "react-router-dom";

import useAuth from "../hooks/useAuth.js";

import {
    validateRegistration,
    getPasswordGuidance
} from "../utils/authValidation.js";

import {
    normalizeApiError
} from "../utils/apiError.js";

import "../styles/auth.css";

const INITIAL_FORM = {
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: ""
};

export default function RegisterPage() {

    const {
        register,
        isAuthenticating,
        isAuthenticated,
        isLoading
    } = useAuth();

    const [formData, setFormData] =
        useState(INITIAL_FORM);

    const [fieldErrors, setFieldErrors] =
        useState({});

    const [submitError, setSubmitError] =
        useState("");

    const [isSuccessful, setIsSuccessful] =
        useState(false);

    const [showPassword, setShowPassword] =
        useState(false);

    const [
        showConfirmPassword,
        setShowConfirmPassword
    ] = useState(false);

    const {
        isRateLimited,
        formattedCountdown,
        progress,
        startCountdown,
        clearCountdown
    } = useRateLimitCountdown();

    const passwordGuidance =
        getPasswordGuidance(formData.password);

    // Update form values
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

            if (name === "password") {
                delete updated.confirmPassword;
            }

            return updated;
        });

        setSubmitError("");
    }

    // Submit registration information
    async function handleSubmit(event) {

        event.preventDefault();

        if (
            isAuthenticating ||
            isLoading ||
            isRateLimited
        ) {
            return;
        }

        setSubmitError("");

        const errors =
            validateRegistration(formData);

        setFieldErrors(errors);

        if (Object.keys(errors).length > 0) {
            return;
        }

        try {

            await register({
                firstName:
                    formData.firstName.trim(),

                lastName:
                    formData.lastName.trim(),

                email:
                    formData.email.trim().toLowerCase(),

                password:
                    formData.password
            });

            // Remove submitted credentials from state
            setFormData(INITIAL_FORM);

            setShowPassword(false);
            setShowConfirmPassword(false);
            clearCountdown();
            setIsSuccessful(true);

        } catch (error) {

            const normalized =
                normalizeApiError(error);

            if (normalized.status === 429) {

                const countdownStarted =
                    startCountdown(
                        normalized.retryAfterSeconds
                    );

                if (countdownStarted) {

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
        }
    }

    // Wait for initial authentication verification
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

    // Prevent unnecessary registration by signed-in users
    if (isAuthenticated) {
        return (
            <main className="auth-page">

                <div className="auth-card auth-success">

                    <h1>You are already signed in</h1>

                    <p>
                        You already have an active
                        ElectronicsHub account.
                    </p>

                    <Link
                        to="/"
                        className="auth-submit auth-link-button"
                    >
                        Return to homepage
                    </Link>

                </div>

            </main>
        );
    }

    // Registration success screen
    if (isSuccessful) {
        return (
            <main className="auth-page">

                <div className="auth-card auth-success">

                    <div className="auth-success-icon">
                        ✓
                    </div>

                    <h1>
                        Account created successfully!
                    </h1>

                    <p>
                        Welcome to ElectronicsHub.
                        Your customer account has
                        been created.
                    </p>

                    <p>
                        You can now sign in to your
                        ElectronicsHub account.
                    </p>

                    <Link
                        to="/login"
                        className="auth-submit auth-link-button"
                    >
                        Sign in
                    </Link>

                </div>

            </main>
        );
    }

    return (
        <main className="auth-page">

            <section
                className="auth-card"
                aria-labelledby="register-heading"
            >

                <header className="auth-header">

                    <div className="auth-brand">
                        <Cpu size={26} strokeWidth={2} />

                        <div>
                            Electronics<span>Hub</span>
                        </div>
                    </div>

                    <h1 id="register-heading">
                        Create your account
                    </h1>

                    <p>
                        Join ElectronicsHub and
                        discover your next upgrade.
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

                {isRateLimited && (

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

                    <div className="auth-name-grid">

                        <div className="auth-field">

                            <label htmlFor="firstName">
                                First name
                            </label>

                            <input
                                id="firstName"
                                name="firstName"
                                type="text"
                                placeholder="First name"
                                autoComplete="given-name"
                                value={formData.firstName}
                                onChange={handleChange}
                                disabled={isAuthenticating}
                                aria-invalid={
                                    Boolean(fieldErrors.firstName)
                                }
                                aria-describedby={
                                    fieldErrors.firstName
                                        ? "firstName-error"
                                        : undefined
                                }
                                required
                            />

                            {fieldErrors.firstName && (
                                <span
                                    id="firstName-error"
                                    className="auth-field-error"
                                >
                                    {fieldErrors.firstName}
                                </span>
                            )}

                        </div>

                        <div className="auth-field">

                            <label htmlFor="lastName">
                                Last name
                            </label>

                            <input
                                id="lastName"
                                name="lastName"
                                type="text"
                                placeholder="Last name"
                                autoComplete="family-name"
                                value={formData.lastName}
                                onChange={handleChange}
                                disabled={isAuthenticating}
                                aria-invalid={
                                    Boolean(fieldErrors.lastName)
                                }
                                aria-describedby={
                                    fieldErrors.lastName
                                        ? "lastName-error"
                                        : undefined
                                }
                                required
                            />

                            {fieldErrors.lastName && (
                                <span
                                    id="lastName-error"
                                    className="auth-field-error"
                                >
                                    {fieldErrors.lastName}
                                </span>
                            )}

                        </div>

                    </div>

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
                                placeholder="Create a password"
                                autoComplete="new-password"
                                value={formData.password}
                                onChange={handleChange}
                                disabled={isAuthenticating}
                                aria-invalid={
                                    Boolean(fieldErrors.password)
                                }
                                aria-describedby={
                                    fieldErrors.password
                                        ? "password-guidance password-error"
                                        : "password-guidance"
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

                        <div
                            className="auth-strength-meter"
                            aria-hidden="true"
                        >
                            {[1, 2, 3, 4].map(segment => (
                                <span
                                    key={segment}
                                    className={
                                        segment <= passwordGuidance.score
                                            ? `auth-strength-active strength-${passwordGuidance.score}`
                                            : ""
                                    }
                                />
                            ))}
                        </div>

                        <div className="auth-password-guidance">

                            <span
                                className={
                                    passwordGuidance.meetsMinimum
                                        ? "auth-guidance-valid"
                                        : ""
                                }
                            >
                                {passwordGuidance.label}
                            </span>

                        </div>

                        <p
                            id="password-guidance"
                            className="auth-help-text"
                        >
                            Use at least 15 characters.
                            A long, unique passphrase is recommended.
                        </p>

                        {fieldErrors.password && (
                            <span
                                id="password-error"
                                className="auth-field-error"
                            >
                                {fieldErrors.password}
                            </span>
                        )}

                    </div>

                    <div className="auth-field">

                        <label htmlFor="confirmPassword">
                            Confirm password
                        </label>

                        <div className="auth-password-wrapper">

                            <input
                                id="confirmPassword"
                                name="confirmPassword"
                                type={
                                    showConfirmPassword
                                        ? "text"
                                        : "password"
                                }
                                placeholder="Confirm your password"
                                autoComplete="new-password"
                                value={formData.confirmPassword}
                                onChange={handleChange}
                                disabled={isAuthenticating}
                                aria-invalid={
                                    Boolean(
                                        fieldErrors.confirmPassword
                                    )
                                }
                                aria-describedby={
                                    fieldErrors.confirmPassword
                                        ? "confirmPassword-error"
                                        : undefined
                                }
                                required
                            />

                            <button
                                type="button"
                                className="auth-password-toggle"
                                onClick={() =>
                                    setShowConfirmPassword(
                                        previous => !previous
                                    )
                                }
                                aria-label={
                                    showConfirmPassword
                                        ? "Hide confirmed password"
                                        : "Show confirmed password"
                                }
                                disabled={isAuthenticating}
                            >
                                {
                                    showConfirmPassword
                                        ? "Hide"
                                        : "Show"
                                }
                            </button>

                        </div>

                        {fieldErrors.confirmPassword && (
                            <span
                                id="confirmPassword-error"
                                className="auth-field-error"
                            >
                                {fieldErrors.confirmPassword}
                            </span>
                        )}

                    </div>

                    <button
                        type="submit"
                        className="auth-submit"
                        disabled={
                            isAuthenticating ||
                            isRateLimited
                        }
                    >

                        {isAuthenticating ? (

                            <>
                                <span
                                    className="auth-spinner"
                                    aria-hidden="true"
                                />

                                Creating account...
                            </>

                        ) : isRateLimited ? (

                            `Try again in ${formattedCountdown}`

                        ) : (

                            "Create account"

                        )}

                    </button>

                </form>

                <footer className="auth-footer">

                    <p>
                        Already have an account?
                        {" "}

                        <Link to="/login">
                            Sign in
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
