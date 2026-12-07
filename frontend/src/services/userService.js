
import api from "./api.js";

// Retrieve the authenticated user's profile
export async function getProfile() {

    const response = await api.get(
        "/users/profile"
    );

    return response.data.data;
}

// Update personal information
export async function updateProfile(values) {

    const response = await api.patch(
        "/users/profile",
        values
    );

    return response.data.data;
}

// Change the current account password
export async function changePassword(values) {

    const response = await api.patch(
        "/users/password",
        values
    );

    return response.data.data;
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

    const response = await api.delete(
        `/users/sessions/${encodeURIComponent(sessionId)}`
    );

    return response.data.data;
}

// Revoke all sessions except the current session
export async function revokeOtherSessions() {

    const response = await api.delete(
        "/users/sessions/others"
    );

    return response.data.data;
}
