
import api from "./api.js";

import {
    AUTH_EVENTS,
    getAuthBoundary,
    assertAuthBoundary,
    advanceAuthBoundary,
    publishAuthEvent,
    runCoordinatedAuthOperation
} from "../utils/authSessionCoordinator.js";

// Retrieve the authenticated user's profile
export async function getProfile() {

    const response = await api.get(
        "/users/profile"
    );

    return response.data.data;
}

// Update personal information
export async function updateProfile(values) {

    const expectedBoundary = getAuthBoundary();

    return runCoordinatedAuthOperation(
        async () => {

            assertAuthBoundary(
                expectedBoundary
            );

            const response = await api.patch(

                "/users/profile",

                values

            );

            publishAuthEvent(
                AUTH_EVENTS.PROFILE_UPDATED
            );

            return response.data.data;
        }
    );
}

// Change the current account password
export async function changePassword(values) {

    const expectedBoundary = getAuthBoundary();

    return runCoordinatedAuthOperation(
        async () => {

            assertAuthBoundary(
                expectedBoundary
            );

            const response = await api.patch(

                "/users/password",

                values

            );

            // The backend has revoked existing sessions.
            advanceAuthBoundary();

            publishAuthEvent(
                AUTH_EVENTS.PASSWORD_CHANGED
            );

            return response.data.data;
        }
    );
}


// Retrieve active authentication sessions
export async function getSessions() {

    const response = await api.get(
        "/users/sessions"
    );

    return response.data.data;
}

// Revoke a specific authenticated session
export async function revokeSession(sessionId) {

    const expectedBoundary = getAuthBoundary();

    return runCoordinatedAuthOperation(
        async () => {

            assertAuthBoundary(
                expectedBoundary
            );

            const response = await api.delete(

                `/users/sessions/${encodeURIComponent(sessionId)}`

            );

            return response.data.data;
        }
    );
}

// Revoke all sessions except the current session
export async function revokeOtherSessions() {

    const expectedBoundary = getAuthBoundary();

    return runCoordinatedAuthOperation(
        async () => {

            assertAuthBoundary(
                expectedBoundary
            );

            const response = await api.delete(
                "/users/sessions/others"
            );

            return response.data.data;
        }
    );
}

