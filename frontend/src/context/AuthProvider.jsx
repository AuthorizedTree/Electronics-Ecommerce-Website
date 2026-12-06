
import {
    useState,
    useEffect,
    useCallback,
    useMemo,
    useRef
} from "react";

import AuthContext from "./AuthContext.js";

import {
    registerUser,
    loginUser,
    getCurrentUser
} from "../services/authService.js";

import {
    normalizeApiError
} from "../utils/apiError.js";

export default function AuthProvider({ children }) {

    // Global authentication state
    const [user, setUser] = useState(null);

    const [isLoading, setIsLoading] =
        useState(true);

    const [isAuthenticating, setIsAuthenticating] =
        useState(false);

    const [error, setError] =
        useState(null);

    // Prevent outdated session requests
    // from overwriting newer authentication state
    const sessionRequestId = useRef(0);

    // Prevent simultaneous login/registration requests
    const actionInProgress = useRef(false);

    // Track whether the provider is mounted
    const mounted = useRef(false);

    // Retrieve the currently authenticated user
    const checkSession = useCallback(async ({
        initial = false
    } = {}) => {

        const requestId =
            ++sessionRequestId.current;

        if (!initial) {
            setIsLoading(true);
            setError(null);
        }

        try {

            const currentUser =
                await getCurrentUser();

            if (
                mounted.current &&
                requestId === sessionRequestId.current
            ) {
                setUser(currentUser);
            }

            return currentUser;

        } catch (requestError) {

            const normalized =
                normalizeApiError(requestError);

            if (
                mounted.current &&
                requestId === sessionRequestId.current
            ) {

                setUser(null);

                // A missing session is normal
                // for visitors who have not logged in
                if (normalized.status !== 401) {
                    setError(normalized);
                }
            }

            return null;

        } finally {

            if (
                mounted.current &&
                requestId === sessionRequestId.current
            ) {
                setIsLoading(false);
            }
        }

    }, []);

    // Verify the session when the application loads
    useEffect(() => {

        mounted.current = true;

        // Start session verification asynchronously
        void Promise.resolve().then(() => {

            if (mounted.current) {
                return checkSession({
                    initial: true
                });
            }

        });

        return () => {

            mounted.current = false;

            sessionRequestId.current += 1;
        };

    }, [checkSession]);

    // Execute an authentication operation
    const runAuthAction = useCallback(async (action) => {

        if (actionInProgress.current) {
            throw new Error(
                "An authentication request is already in progress."
            );
        }

        actionInProgress.current = true;

        setIsAuthenticating(true);
        setError(null);

        try {

            return await action();

        } catch (requestError) {

            if (mounted.current) {
                setError(
                    normalizeApiError(requestError)
                );
            }

            throw requestError;

        } finally {

            actionInProgress.current = false;

            if (mounted.current) {
                setIsAuthenticating(false);
            }
        }

    }, []);

    // Register a new customer
    const register = useCallback(async (registrationData) => {

        return runAuthAction(async () => {

            const result =
                await registerUser(registrationData);

            // Registration does not automatically
            // create an authenticated session
            return result;

        });

    }, [runAuthAction]);

    // Log into an existing account
    const login = useCallback(async (credentials) => {

        return runAuthAction(async () => {

            const result =
                await loginUser(credentials);

            if (mounted.current) {

                // Invalidate older session requests
                sessionRequestId.current += 1;

                setUser(result.user);
                setIsLoading(false);
                setError(null);
            }

            return result;

        });

    }, [runAuthAction]);

    // Clear authentication errors
    const clearError = useCallback(() => {

        setError(null);

    }, []);

    // Derived authentication information
    const isAuthenticated = Boolean(user);

    const isCustomer =
        user?.role === "CUSTOMER";

    const isSeller =
        user?.role === "SELLER";

    const isAdmin =
        user?.role === "ADMIN";

    // Shared context value
    const value = useMemo(() => ({

        user,
        isAuthenticated,
        isLoading,
        isAuthenticating,

        isCustomer,
        isSeller,
        isAdmin,

        error,

        login,
        register,
        checkSession,
        clearError

    }), [
        user,
        isAuthenticated,
        isLoading,
        isAuthenticating,
        isCustomer,
        isSeller,
        isAdmin,
        error,
        login,
        register,
        checkSession,
        clearError
    ]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}
