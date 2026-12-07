
import { useState } from "react";

import { useNavigate } from "react-router-dom";

import {
    LockKeyhole,
    ShieldAlert
} from "lucide-react";

import useAuth from "../../hooks/useAuth.js";

import {
    changePassword
} from "../../services/userService.js";

function PasswordField({
    id,
    label,
    value,
    onChange,
    autoComplete,
    disabled
}) {

    const [visible, setVisible] =
        useState(false);

    return (

        <div className="account-field">

            <label htmlFor={id}>
                {label}
            </label>

            <div className="account-password-input">

                <input
                    id={id}
                    type={visible ? "text" : "password"}
                    value={value}
                    onChange={event =>
                        onChange(event.target.value)
                    }
                    autoComplete={autoComplete}
                    disabled={disabled}
                    required
                />

                <button
                    type="button"
                    disabled={disabled}
                    aria-label={
                        `${visible ? "Hide" : "Show"} ${label.toLowerCase()}`
                    }
                    onClick={() =>
                        setVisible(previous => !previous)
                    }
                >
                    {visible ? "Hide" : "Show"}
                </button>

            </div>

        </div>
    );
}

export default function PasswordForm() {

    const navigate = useNavigate();

    const {
        clearAuthentication,
        checkSession
    } = useAuth();

    const [currentPassword, setCurrentPassword] =
        useState("");

    const [newPassword, setNewPassword] =
        useState("");

    const [confirmPassword, setConfirmPassword] =
        useState("");

    const [isSaving, setIsSaving] =
        useState(false);

    const [error, setError] =
        useState("");

    async function handleSubmit(event) {

        event.preventDefault();

        setError("");

        if (isSaving) {
            return;
        }

        if (!currentPassword) {

            setError(
                "Enter your current password."
            );

            return;
        }

        if ([...newPassword].length < 15) {

            setError(
                "Your new password must contain at least 15 characters."
            );

            return;
        }

        const encoder = new TextEncoder();

        if (
            encoder.encode(currentPassword).length > 1024 ||
            encoder.encode(newPassword).length > 1024
        ) {

            setError(
                "Password exceeds the maximum allowed size."
            );

            return;
        }

        if (newPassword === currentPassword) {

            setError(
                "Your new password must differ from your current password."
            );

            return;
        }

        if (newPassword !== confirmPassword) {

            setError(
                "The new passwords do not match."
            );

            return;
        }

        setIsSaving(true);

        try {

            await changePassword({

                currentPassword,
                newPassword

            });

            // Remove sensitive form values
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");

            // The server has already revoked all sessions
            // and removed the authentication cookies.
            clearAuthentication();

            navigate("/login", {
                replace: true,
                state: {
                    passwordChanged: true
                }
            });

        } catch (requestError) {

            if (requestError.response?.status === 401) {

                setError(
                    "Authentication expired. Please verify your session and try again."
                );

                await checkSession();

            } else {

                setError(
                    requestError.response?.data?.message ||
                    "Unable to change your password."
                );
            }

        } finally {

            setIsSaving(false);
        }
    }

    return (

        <section className="account-panel">

            <div className="account-panel-heading">

                <h2>Change password</h2>

                <p>
                    Keep your account protected with
                    a strong, unique password.
                </p>

            </div>

            <form
                className="account-form"
                onSubmit={handleSubmit}
            >

                {error && (

                    <div
                        className="account-message account-message-error"
                        role="alert"
                    >
                        {error}
                    </div>

                )}

                <PasswordField
                    id="current-password"
                    label="Current password"
                    value={currentPassword}
                    onChange={setCurrentPassword}
                    autoComplete="current-password"
                    disabled={isSaving}
                />

                <PasswordField
                    id="new-password"
                    label="New password"
                    value={newPassword}
                    onChange={setNewPassword}
                    autoComplete="new-password"
                    disabled={isSaving}
                />

                <small className="account-field-help">

                    Use at least 15 characters.
                    A long, unique passphrase is recommended.

                </small>

                <PasswordField
                    id="confirm-new-password"
                    label="Confirm new password"
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    autoComplete="new-password"
                    disabled={isSaving}
                />

                <div className="account-warning">

                    <ShieldAlert
                        size={21}
                        aria-hidden="true"
                    />

                    <p>
                        Changing your password will
                        sign you out of all existing
                        sessions, including this browser.
                    </p>

                </div>

                <div className="account-form-actions">

                    <button
                        type="submit"
                        className="account-primary-button"
                        disabled={isSaving}
                    >

                        <LockKeyhole
                            size={18}
                            aria-hidden="true"
                        />

                        {isSaving
                            ? "Changing password..."
                            : "Change password"}

                    </button>

                </div>

            </form>

        </section>
    );
}
