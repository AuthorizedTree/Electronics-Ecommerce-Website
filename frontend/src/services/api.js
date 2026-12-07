
import axios from "axios";

const configuration = {
    baseURL: `${import.meta.env.VITE_API_URL}/api`,
    timeout: 10000,
    withCredentials: true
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
export function refreshAccessToken() {

    if (logoutPromise) {

        return Promise.reject(
            new Error("Sign out is in progress.")
        );
    }

    if (!refreshPromise) {

        refreshPromise = sessionApi
            .post("/auth/refresh")

            .then(response => {

                sessionVersion += 1;

                return response.data.data;
            })

            .catch(error => {

                if (error.response?.status === 401) {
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
export function endSessionRequest() {

    if (!logoutPromise) {

        logoutPromise = (async () => {

            if (refreshPromise) {

                try {
                    await refreshPromise;
                } catch {
                    // Continue signing out
                }
            }

            await sessionApi.post("/auth/logout");

            sessionVersion += 1;

            notifySessionExpired();

        })().finally(() => {
            logoutPromise = null;
        });
    }

    return logoutPromise;
}

// Record the authentication version used by each request
api.interceptors.request.use(config => {

    config._sessionVersion = sessionVersion;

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

        // Another request may already have renewed
        // the authentication cookies
        if (
            originalRequest._sessionVersion ===
            sessionVersion
        ) {

            await refreshAccessToken();
        }

        if (logoutPromise) {
            throw error;
        }

        // Retry the original request only once
        return api(originalRequest);
    }
);

export default api;
