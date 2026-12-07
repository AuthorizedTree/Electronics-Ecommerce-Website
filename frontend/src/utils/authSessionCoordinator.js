
import {
    AUTH_EVENTS,
    withAuthLock,
    createAuthSynchronizer
} from "./authSynchronization.js";

let synchronizer = null;

function getSynchronizer() {

    if (!synchronizer) {

        synchronizer = createAuthSynchronizer({

            Channel: globalThis.window?.BroadcastChannel

        });
    }

    return synchronizer;
}


// Publish an authentication lifecycle event
export function publishAuthEvent(type) {

    return getSynchronizer().publish(type);
}


// Subscribe to events from other browser tabs
export function subscribeToAuthEvents(listener) {

    return getSynchronizer().subscribe(listener);
}


// Execute an operation under the shared browser lock
export function runCoordinatedAuthOperation(operation) {

    return withAuthLock(operation);
}


export { AUTH_EVENTS };

const AUTH_BOUNDARY_KEY =
    "electronicshub-auth-boundary";

let localBoundary = "initial";


// Read the current authentication generation
export function getAuthBoundary() {

    try {

        return globalThis.localStorage?.getItem(
            AUTH_BOUNDARY_KEY
        ) ?? localBoundary;

    } catch {

        return localBoundary;
    }
}


// Record a successful authentication transition
export function advanceAuthBoundary() {

    localBoundary = globalThis.crypto.randomUUID();

    try {

        globalThis.localStorage?.setItem(

            AUTH_BOUNDARY_KEY,

            localBoundary

        );

    } catch {

        // Local protection remains available.
    }

    return localBoundary;
}


// Reject operations created before an account transition
export function assertAuthBoundary(expectedBoundary) {

    if (getAuthBoundary() !== expectedBoundary) {

        const error = new Error(
            "Authentication changed. Please try again."
        );

        error.code = "AUTH_BOUNDARY_CHANGED";

        throw error;
    }
}
