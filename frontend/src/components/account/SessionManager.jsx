
import {
    useState,
    useEffect
} from "react";

import {
    Monitor,
    RefreshCw,
    ShieldCheck,
    LogOut
} from "lucide-react";

import useAuth from "../../hooks/useAuth.js";

import {
    getSessions,
    revokeSession,
    revokeOtherSessions
} from "../../services/userService.js";

function formatDate(value) {

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Unavailable";
    }

    return date.toLocaleString();
}

export default function SessionManager() {

    const { checkSession } = useAuth();

    const [sessions, setSessions] =
        useState([]);

    const [isLoading, setIsLoading] =
        useState(true);

    const [pendingAction, setPendingAction] =
        useState(null);

    const [error, setError] =
        useState("");

    const [success, setSuccess] =
        useState("");

    useEffect(() => {

        let cancelled = false;

        getSessions()

            .then(result => {

                if (!cancelled) {
                    setSessions(result);
                }
            })

            .catch(requestError => {

                if (!cancelled) {

                    setError(
                        requestError.response?.data?.message ||
                        "Unable to retrieve your sessions."
                    );
                }
            })

            .finally(() => {

                if (!cancelled) {
                    setIsLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };

    }, []);

    async function reloadSessions() {

        setIsLoading(true);
        setError("");
        setSuccess("");

        try {

            const result = await getSessions();

            setSessions(result);

        } catch (requestError) {

            setError(
                requestError.response?.data?.message ||
                "Unable to retrieve your sessions."
            );

        } finally {

            setIsLoading(false);
        }
    }

    async function handleRevoke(sessionId) {

        if (pendingAction || isLoading) {
            return;
        }

        setPendingAction(sessionId);
        setError("");
        setSuccess("");

        try {

            await revokeSession(sessionId);

            setSessions(previous =>

                previous.filter(
                    session => session.id !== sessionId
                )

            );

            setSuccess(
                "Session revoked successfully."
            );

        } catch (requestError) {

            setError(
                requestError.response?.data?.message ||
                "Unable to revoke the session."
            );

            if (requestError.response?.status === 401) {
                await checkSession();
            }

        } finally {

            setPendingAction(null);
        }
    }

    async function handleRevokeOthers() {

        if (pendingAction || isLoading) {
            return;
        }

        setPendingAction("others");
        setError("");
        setSuccess("");

        try {

            const result =
                await revokeOtherSessions();

            setSessions(previous =>

                previous.filter(
                    session => session.isCurrent
                )

            );

            setSuccess(
                `${result.revokedSessions} other session(s) revoked.`
            );

        } catch (requestError) {

            setError(
                requestError.response?.data?.message ||
                "Unable to revoke other sessions."
            );

            if (requestError.response?.status === 401) {
                await checkSession();
            }

        } finally {

            setPendingAction(null);
        }
    }

    const otherSessionCount =
        sessions.filter(
            session => !session.isCurrent
        ).length;

    return (

        <section className="account-panel">

            <div className="account-panel-heading">

                <h2>Active sessions</h2>

                <p>
                    Review and manage your authenticated
                    sessions.
                </p>

            </div>

            <div className="account-session-toolbar">

                <span>
                    {sessions.length} active session(s)
                </span>

                <button
                    type="button"
                    className="account-secondary-button"
                    onClick={reloadSessions}
                    disabled={
                        isLoading || Boolean(pendingAction)
                    }
                >

                    <RefreshCw
                        size={16}
                        aria-hidden="true"
                    />

                    Refresh

                </button>

            </div>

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

            {isLoading ? (

                <p role="status">
                    Loading your sessions...
                </p>

            ) : (

                <div className="account-session-list">

                    {sessions.length === 0 && (

                        <p>No active sessions found.</p>

                    )}

                    {sessions.map(session => (

                        <article
                            key={session.id}
                            className="account-session-item"
                        >

                            <div className="account-session-icon">

                                <Monitor
                                    size={25}
                                    aria-hidden="true"
                                />

                            </div>

                            <div className="account-session-information">

                                <h3>

                                    {session.isCurrent
                                        ? "Current session"
                                        : "Other session"}

                                </h3>

                                <p>
                                    Created: {
                                        formatDate(
                                            session.createdAt
                                        )
                                    }
                                </p>

                                <p>
                                    Last updated: {
                                        formatDate(
                                            session.updatedAt
                                        )
                                    }
                                </p>

                                <p>
                                    Expires: {
                                        formatDate(
                                            session.expiresAt
                                        )
                                    }
                                </p>

                            </div>

                            {session.isCurrent ? (

                                <span className="account-current-session">

                                    <ShieldCheck
                                        size={17}
                                        aria-hidden="true"
                                    />

                                    Current

                                </span>

                            ) : (

                                <button
                                    type="button"
                                    className="account-secondary-button"
                                    disabled={
                                        Boolean(pendingAction)
                                    }
                                    onClick={() =>
                                        handleRevoke(session.id)
                                    }
                                >

                                    {pendingAction === session.id
                                        ? "Revoking..."
                                        : "Revoke"}

                                </button>

                            )}

                        </article>

                    ))}

                </div>

            )}

            <div className="account-form-actions">

                <button
                    type="button"
                    className="account-secondary-button"
                    disabled={
                        isLoading ||
                        Boolean(pendingAction) ||
                        otherSessionCount === 0
                    }
                    onClick={handleRevokeOthers}
                >

                    <LogOut
                        size={18}
                        aria-hidden="true"
                    />

                    {pendingAction === "others"
                        ? "Signing out..."
                        : "Sign out of other sessions"}

                </button>

            </div>

        </section>
    );
}
