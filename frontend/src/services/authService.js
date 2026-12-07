
import api, {
    refreshAccessToken,
    endSessionRequest
} from "./api.js";

import {
    AUTH_EVENTS,
    advanceAuthBoundary,
    publishAuthEvent,
    runCoordinatedAuthOperation
} from "../utils/authSessionCoordinator.js";

// Register a new customer account
export async function registerUser({
    firstName,
    lastName,
    email,
    password
}) {

    const response = await api.post(
        "/auth/register",
        {
            firstName,
            lastName,
            email,
            password
        }
    );

    return response.data.data;
}

// Log into an existing account
export async function loginUser({
    email,
    password
}) {

    return runCoordinatedAuthOperation(
        async () => {

            const response = await api.post(

                "/auth/login",

                {
                    email,
                    password
                }

            );

            // A successful login establishes
            // a new authentication generation.
            advanceAuthBoundary();

            publishAuthEvent(
                AUTH_EVENTS.SIGNED_IN
            );

            return response.data.data;
        }
    );
}


// Retrieve the currently authenticated user
export async function getCurrentUser() {

    const response = await api.get(
        "/auth/me"
    );

    return response.data.data.user;
}

// Verify customer resource access
export async function checkCustomerAccess() {

    const response = await api.get(
        "/access/customer"
    );

    return response.data.data;
}

// Verify seller resource access
export async function checkSellerAccess() {

    const response = await api.get(
        "/access/seller"
    );

    return response.data.data;
}

// Verify administrator resource access
export async function checkAdminAccess() {

    const response = await api.get(
        "/access/admin"
    );

    return response.data.data;
}

// Manually renew an authenticated session
export async function refreshSession() {

    return refreshAccessToken();
}

// Revoke the current session and clear cookies
export async function logoutUser() {

    return endSessionRequest();
}