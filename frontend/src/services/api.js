
import axios from "axios";

import {
    AUTH_EVENTS,
    publishAuthEvent,
    runCoordinatedAuthOperation,
    getAuthBoundary,
    advanceAuthBoundary,
    assertAuthBoundary
} from "../utils/authSessionCoordinator.js";


const csrfHeaders = {
    "X-CSRF-Protection": "1"
};

const configuration = {
    baseURL:
        `${import.meta.env.VITE_API_URL}/api`,
    timeout: 10000,
    withCredentials: true,
    headers: {
        post: {
            ...csrfHeaders
        },
        put: {
            ...csrfHeaders
        },
        patch: {
            ...csrfHeaders
        },
        delete: {
            ...csrfHeaders
        }
    }
};

// Main API client
const api = axios.create(configuration);

// Separate client prevents recursive refresh requests
const sessionApi = axios.create(configuration);

let refreshPromise = null;
let logoutPromise = null;
let sessionVersion = 0;

const sessionExpiredListeners = new Set();

// Subscribe to session expiration notifications
export function subscribeToSessionExpired(listener) {

    sessionExpiredListeners.add(listener);

    return () => {
        sessionExpiredListeners.delete(listener);
    };
}

function notifySessionExpired() {

    for (const listener of sessionExpiredListeners) {
        listener();
    }
}

// Allow multiple failed requests to share one refresh
// Coordinate refresh requests within and across browser tabs

// Coordinate refresh requests within and across browser tabs
export function refreshAccessToken(
    expectedBoundary = getAuthBoundary()
) {

    if (logoutPromise) {

        return Promise.reject(
            new Error("Sign out is in progress.")
        );
    }

    if (!refreshPromise) {

        refreshPromise =
            runCoordinatedAuthOperation(async () => {

                // Verify the authentication boundary
                assertAuthBoundary(expectedBoundary);

                // Logout may have started while waiting
                // for the shared authentication lock.
                if (logoutPromise) {

                    throw new Error(
                        "Sign out is in progress."
                    );
                }

                // Check whether another tab has already
                // restored valid authentication cookies.
                try {

                    const response =
                        await sessionApi.get("/auth/me");

                    sessionVersion += 1;

                    return response.data.data;

                } catch (error) {

                    // Only a 401 should trigger renewal.
                    // Do not refresh after network errors
                    // or unexpected server failures.
                    if (error.response?.status !== 401) {

                        throw error;
                    }
                }

                if (logoutPromise) {

                    throw new Error(
                        "Sign out is in progress."
                    );
                }

                // Recheck the authentication boundary
                // before rotating the refresh token.
                assertAuthBoundary(expectedBoundary);

                // Refresh credentials while holding
                // the shared browser authentication lock.
                const response =
                    await sessionApi.post("/auth/refresh");

                sessionVersion += 1;

                publishAuthEvent(
                    AUTH_EVENTS.SESSION_REFRESHED
                );

                return response.data.data;

            })

            .catch(error => {

                if (
                    error.response?.status === 401 ||
                    error.code === "AUTH_LOCK_UNAVAILABLE"
                ) {

                    sessionVersion += 1;

                    notifySessionExpired();
                }

                throw error;
            })

            .finally(() => {

                refreshPromise = null;

            });
    }

    return refreshPromise;
}


// Coordinate logout with any ongoing refresh
// Coordinate logout with authentication operations
export function endSessionRequest() {

    if (!logoutPromise) {

    const expectedBoundary = getAuthBoundary();

    logoutPromise = (async () => {

            // Finish any existing refresh BEFORE
            // attempting to acquire the shared lock.
            if (refreshPromise) {

                try {

                    await refreshPromise;

                } catch {

                    // Continue signing out.
                }
            }

            await runCoordinatedAuthOperation(
                async () => {
                    assertAuthBoundary(expectedBoundary);

                    await sessionApi.post("/auth/logout");

                    advanceAuthBoundary();

                    sessionVersion += 1;

                    notifySessionExpired();

                    publishAuthEvent(
                        AUTH_EVENTS.SIGNED_OUT
                    );
                }
            );

        })().finally(() => {

            logoutPromise = null;

        });
    }

    return logoutPromise;
}


// Record the authentication version used by each request
api.interceptors.request.use(config => {

    config._sessionVersion = sessionVersion;

    if (!config._retry) {

        config._authBoundary =
            getAuthBoundary();

    } else {

        assertAuthBoundary(
            config._authBoundary
        );
    }

    return config;
});

// Automatically recover from expired access tokens
api.interceptors.response.use(

    response => response,

    async error => {

        const originalRequest = error.config;

        if (
            error.response?.status !== 401 ||
            !originalRequest ||
            originalRequest._retry ||
            logoutPromise
        ) {
            throw error;
        }

        const method =
            originalRequest.method?.toLowerCase();

        const path =
            originalRequest.url?.split("?")[0];

        // Only retry safe requests automatically
        if (
            method !== "get" &&
            method !== "head"
        ) {
            throw error;
        }

        // Limit renewal to known protected endpoints
        if (
            path !== "/auth/me" &&
            !path?.startsWith("/access/") &&
            path !== "/users/profile" &&
            path !== "/users/sessions"
        ) {
            throw error;
        }

        originalRequest._retry = true;

        // Do not retry requests from an older
        // authentication generation.
        assertAuthBoundary(
            originalRequest._authBoundary
        );

        if (
            originalRequest._sessionVersion ===
            sessionVersion
        ) {

            await refreshAccessToken(
                originalRequest._authBoundary
            );
        }

        if (logoutPromise) {

            throw error;
        }

        // Authentication may have changed while
        // waiting for the refresh operation.
        assertAuthBoundary(
            originalRequest._authBoundary
        );

        // Retry the original safe request once
        return api(originalRequest);

    }
);

export default api;
