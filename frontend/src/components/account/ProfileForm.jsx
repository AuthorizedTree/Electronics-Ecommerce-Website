
import { useState } from "react";

import {
    Save,
    LockKeyhole
} from "lucide-react";

import useAuth from "../../hooks/useAuth.js";

import {
    updateProfile
} from "../../services/userService.js";

export default function ProfileForm({ user }) {

    const {
        updateAuthenticatedUser,
        checkSession
    } = useAuth();

    const [firstName, setFirstName] =
        useState(user.firstName);

    const [lastName, setLastName] =
        useState(user.lastName);

    const [isSaving, setIsSaving] =
        useState(false);

    const [error, setError] =
        useState("");

    const [success, setSuccess] =
        useState("");

    const hasChanges =
        firstName.trim() !== user.firstName ||
        lastName.trim() !== user.lastName;

    function resetMessages() {

        setError("");
        setSuccess("");
    }

    async function handleSubmit(event) {

        event.preventDefault();

        resetMessages();

        if (isSaving || !hasChanges) {
            return;
        }

        if (
            !firstName.trim() ||
            !lastName.trim()
        ) {

            setError(
                "First and last names are required."
            );

            return;
        }

        setIsSaving(true);

        try {

            const updatedUser =
                await updateProfile({

                    firstName: firstName.trim(),

                    lastName: lastName.trim()

                });

            updateAuthenticatedUser(updatedUser);

            setFirstName(updatedUser.firstName);
            setLastName(updatedUser.lastName);

            setSuccess(
                "Profile updated successfully."
            );

        } catch (requestError) {

            if (requestError.response?.status === 401) {

                setError(
                    "Your authentication expired. Please try again after session verification."
                );

                await checkSession();

            } else {

                setError(
                    requestError.response?.data?.message ||
                    "Unable to update your profile."
                );
            }

        } finally {

            setIsSaving(false);
        }
    }

    function handleReset() {

        setFirstName(user.firstName);
        setLastName(user.lastName);

        resetMessages();
    }

    return (

        <section className="account-panel">

            <div className="account-panel-heading">

                <h2>Personal information</h2>

                <p>
                    Manage your personal account details.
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

                {success && (

                    <div
                        className="account-message account-message-success"
                        role="status"
                    >
                        {success}
                    </div>

                )}

                <div className="account-form-grid">

                    <div className="account-field">

                        <label htmlFor="profile-first-name">
                            First name
                        </label>

                        <input
                            id="profile-first-name"
                            type="text"
                            value={firstName}
                            autoComplete="given-name"
                            maxLength={100}
                            required
                            disabled={isSaving}
                            onChange={event => {

                                setFirstName(
                                    event.target.value
                                );

                                resetMessages();
                            }}
                        />

                    </div>

                    <div className="account-field">

                        <label htmlFor="profile-last-name">
                            Last name
                        </label>

                        <input
                            id="profile-last-name"
                            type="text"
                            value={lastName}
                            autoComplete="family-name"
                            maxLength={100}
                            required
                            disabled={isSaving}
                            onChange={event => {

                                setLastName(
                                    event.target.value
                                );

                                resetMessages();
                            }}
                        />

                    </div>

                </div>

                <div className="account-field">

                    <label htmlFor="profile-email">
                        Email address
                    </label>

                    <div className="account-input-icon">

                        <input
                            id="profile-email"
                            type="email"
                            value={user.email}
                            readOnly
                        />

                        <LockKeyhole
                            size={17}
                            aria-hidden="true"
                        />

                    </div>

                    <small>
                        Email changes currently require
                        a separate verification process.
                    </small>

                </div>

                <dl className="account-status-list">

                    <div>

                        <dt>Account status</dt>

                        <dd className={
                            user.isActive
                                ? "account-status-active"
                                : "account-status-warning"
                        }>
                            {user.isActive
                                ? "Active"
                                : "Inactive"}
                        </dd>

                    </div>

                    <div>

                        <dt>Email verification</dt>

                        <dd className={
                            user.emailVerified
                                ? "account-status-active"
                                : "account-status-warning"
                        }>
                            {user.emailVerified
                                ? "Verified"
                                : "Not verified"}
                        </dd>

                    </div>

                </dl>

                <div className="account-form-actions">

                    <button
                        type="button"
                        className="account-secondary-button"
                        onClick={handleReset}
                        disabled={isSaving || !hasChanges}
                    >
                        Cancel changes
                    </button>

                    <button
                        type="submit"
                        className="account-primary-button"
                        disabled={isSaving || !hasChanges}
                    >

                        <Save
                            size={18}
                            aria-hidden="true"
                        />

                        {isSaving
                            ? "Saving..."
                            : "Save changes"}

                    </button>

                </div>

            </form>

        </section>
    );
}
