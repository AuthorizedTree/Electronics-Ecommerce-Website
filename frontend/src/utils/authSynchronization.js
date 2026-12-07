
export const AUTH_LOCK_NAME =
    "electronicshub-auth-session";

export const AUTH_CHANNEL_NAME =
    "electronicshub-auth-events";

export const AUTH_EVENTS = Object.freeze({

    SESSION_REFRESHED: "SESSION_REFRESHED",

    SIGNED_IN: "SIGNED_IN",

    SIGNED_OUT: "SIGNED_OUT",

    SESSION_EXPIRED: "SESSION_EXPIRED",

    PASSWORD_CHANGED: "PASSWORD_CHANGED",

    PROFILE_UPDATED: "PROFILE_UPDATED"

});

const validEvents =
    new Set(Object.values(AUTH_EVENTS));


// Coordinate sensitive authentication operations
export async function withAuthLock(
    operation,
    {
        lockManager = globalThis.navigator?.locks
    } = {}
) {

    if (typeof operation !== "function") {

        throw new TypeError(
            "Authentication operation must be a function."
        );
    }

    // Do not perform an uncoordinated refresh when
    // browser-wide locking is unavailable.
    if (
        !lockManager ||
        typeof lockManager.request !== "function"
    ) {

        const error = new Error(
            "Browser authentication synchronization is unavailable."
        );

        error.code = "AUTH_LOCK_UNAVAILABLE";

        throw error;
    }

    return lockManager.request(

        AUTH_LOCK_NAME,

        {
            mode: "exclusive"
        },

        async () => operation()

    );
}


// Create an authentication communication channel
export function createAuthSynchronizer(
    {
        Channel = globalThis.BroadcastChannel
    } = {}
) {

    let channel = null;

    let closed = false;

    const listeners = new Set();

    if (typeof Channel === "function") {

        try {

            channel = new Channel(
                AUTH_CHANNEL_NAME
            );

        } catch {

            channel = null;
        }
    }

    function handleMessage(event) {

        if (closed) {
            return;
        }

        const message = event.data;

        // Reject malformed or unsupported messages
        if (
            !message ||
            typeof message !== "object" ||
            !validEvents.has(message.type)
        ) {
            return;
        }

        // Only expose the event type to subscribers
        const safeMessage = {
            type: message.type
        };

        for (const listener of listeners) {

            try {

                listener(safeMessage);

            } catch {

                // One listener must not prevent
                // other listeners from receiving an event.
            }
        }
    }

    channel?.addEventListener(
        "message",
        handleMessage
    );

    function publish(type) {

        if (closed || !validEvents.has(type)) {
            return false;
        }

        if (!channel) {
            return false;
        }

        try {

            // Never broadcast authentication credentials.
            channel.postMessage({
                type
            });

            return true;

        } catch {

            return false;
        }
    }

    function subscribe(listener) {

        if (typeof listener !== "function") {

            throw new TypeError(
                "Authentication listener must be a function."
            );
        }

        if (closed) {

            return () => {};
        }

        listeners.add(listener);

        return () => {

            listeners.delete(listener);
        };
    }

    function close() {

        if (closed) {
            return;
        }

        closed = true;

        listeners.clear();

        if (channel) {

            channel.removeEventListener(
                "message",
                handleMessage
            );

            channel.close();

            channel = null;
        }
    }

    return {

        publish,

        subscribe,

        close,

        get isAvailable() {

            return !closed && channel !== null;
        }

    };
}
