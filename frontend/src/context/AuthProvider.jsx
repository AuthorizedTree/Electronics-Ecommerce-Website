import {
    registerUser,
    loginUser,
    getCurrentUser,
    logoutUser
} from "../services/authService.js";

import {
    subscribeToSessionExpired
} from "../services/api.js";

import {
    AUTH_EVENTS,
    subscribeToAuthEvents
} from "../utils/authSessionCoordinator.js";

import {
    useState,
    useEffect,
    useCallback,
    useMemo,
    useRef
} from "react";

import AuthContext from "./AuthContext.js";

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

    const [isSigningOut, setIsSigningOut] =
        useState(false);

    // Prevent outdated session requests
    // from overwriting newer authentication state
    const sessionRequestId = useRef(0);

    // Prevent simultaneous login/registration requests
    const actionInProgress = useRef(false);

    // Defer remote synchronization during local authentication
    const pendingAuthSynchronization = useRef(false);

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


    // Subscribe to session expiration notifications
    useEffect(() => {

        return subscribeToSessionExpired(() => {

            // Prevent older requests from restoring
            // authentication after session expiration
            sessionRequestId.current += 1;

            setUser(null);
            setIsLoading(false);

        });

    }, []);

    // Synchronize authentication changes from other browser tabs
    useEffect(() => {

        return subscribeToAuthEvents(({ type }) => {

            if (!mounted.current) {
                return;
            }

            // Refresh rotation alone does not change
            // the authenticated user's identity.
            if (type === AUTH_EVENTS.SESSION_REFRESHED) {

                return;
            }

            // Invalidate older session verification requests.
            sessionRequestId.current += 1;

            // Defer verification while a local authentication
            // operation is still in progress.
            if (actionInProgress.current) {

                pendingAuthSynchronization.current = true;

                return;
            }

            // Treat messages as notifications, not as
            // authoritative authentication information.
            void checkSession({
                initial: true
            });

        });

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

                if (pendingAuthSynchronization.current) {

                    pendingAuthSynchronization.current = false;

                    void checkSession({
                        initial: true
                    });
                }
            }
        }

    }, [checkSession]);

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

    const logout = useCallback(async () => {

        if (actionInProgress.current) {
            return false;
        }

        actionInProgress.current = true;

        sessionRequestId.current += 1;

        setIsSigningOut(true);
        setError(null);

        try {

            await logoutUser();

            if (mounted.current) {

                sessionRequestId.current += 1;

                setUser(null);
                setIsLoading(false);
            }

            return true;

        } catch (requestError) {

            if (mounted.current) {

                setError(
                    normalizeApiError(requestError)
                );

                setIsLoading(false);
            }

            throw requestError;

        } finally {

            actionInProgress.current = false;

            if (mounted.current) {

                setIsSigningOut(false);

                if (pendingAuthSynchronization.current) {

                    pendingAuthSynchronization.current = false;

                    void checkSession({
                        initial: true
                    });
                }
            }
        }
    }, [checkSession]);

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

    // Update the currently authenticated user's information
    const updateAuthenticatedUser = useCallback(
        updatedUser => {

            // Invalidate older session verification requests
            sessionRequestId.current += 1;

            setUser(previousUser => {

                if (
                    !previousUser ||
                    previousUser.id !== updatedUser.id
                ) {
                    return previousUser;
                }

                return {
                    ...previousUser,
                    ...updatedUser
                };
            });

            setIsLoading(false);
        },
        []
    );


    // Clear authentication after server-side session revocation
    const clearAuthentication = useCallback(() => {

        sessionRequestId.current += 1;

        setUser(null);
        setError(null);
        setIsLoading(false);

    }, []);

    // Shared context value
    const value = useMemo(() => ({

        user,
        isAuthenticated,
        isLoading,
        isAuthenticating,
        isSigningOut,

        isCustomer,
        isSeller,
        isAdmin,

        error,

        login,
        register,
        logout,
        checkSession,
        clearError,

        updateAuthenticatedUser,
        clearAuthentication

    }), [

        user,
        isAuthenticated,
        isLoading,
        isAuthenticating,
        isSigningOut,

        isCustomer,
        isSeller,
        isAdmin,

        error,

        login,
        register,
        logout,
        checkSession,
        clearError,

        updateAuthenticatedUser,
        clearAuthentication

    ]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}
