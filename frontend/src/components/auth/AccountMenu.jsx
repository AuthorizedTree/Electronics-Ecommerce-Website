
import {
    useState,
    useEffect,
    useRef,
    useId
} from "react";

import {
    Link,
    useLocation,
    useNavigate
} from "react-router-dom";

import {
    UserRound,
    ChevronDown,
    LogIn,
    UserPlus,
    Store,
    ShieldCheck,
    LogOut
} from "lucide-react";

import useAuth from "../../hooks/useAuth.js";

import "../../styles/accountMenu.css";

export default function AccountMenu() {

    const {
        user,
        isAuthenticated,
        isLoading,
        isSeller,
        isAdmin,
        isSigningOut,
        isAuthenticating,
        logout
    } = useAuth();

    const location = useLocation();

    const navigate = useNavigate();

    const [logoutError, setLogoutError] =
        useState("");

    // Track the location where the menu was opened
    const [openedLocation, setOpenedLocation] =
        useState(null);

    const isOpen =
        openedLocation === location;

    const menuRef = useRef(null);
    const buttonRef = useRef(null);

    const menuId = useId();

    function closeMenu() {
        setOpenedLocation(null);
    }

    async function handleLogout() {

        setLogoutError("");

        try {

            const success = await logout();

            if (success) {

                closeMenu();

                navigate("/", {
                    replace: true
                });
            }

        } catch {

            setLogoutError(
                "Unable to sign out. Please try again."
            );
        }
    }

    function toggleMenu() {

        setOpenedLocation(previous =>
            previous === location
                ? null
                : location
        );
    }

    // Close the menu when clicking outside
    // or pressing Escape
    useEffect(() => {

        if (!isOpen) {
            return;
        }

        function handleOutsideClick(event) {

            if (
                menuRef.current &&
                !menuRef.current.contains(event.target)
            ) {
                setOpenedLocation(null);
            }
        }

        function handleKeyDown(event) {

            if (event.key === "Escape") {

                setOpenedLocation(null);

                buttonRef.current?.focus();
            }
        }

        document.addEventListener(
            "pointerdown",
            handleOutsideClick
        );

        document.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {

            document.removeEventListener(
                "pointerdown",
                handleOutsideClick
            );

            document.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };

    }, [isOpen]);

    const signedIn =
        isAuthenticated && Boolean(user);

    const roleLabels = {
        CUSTOMER: "Customer account",
        SELLER: "Seller account",
        ADMIN: "Administrator account"
    };

    const accountLabel = isLoading
        ? "Account"
        : signedIn
            ? `Hi, ${user.firstName}`
            : "Account";

    return (
        <div
            className="navbar-account"
            ref={menuRef}
        >

            <button
                ref={buttonRef}
                type="button"
                className={
                    `navbar-account-trigger ${
                        isOpen ? "account-menu-open" : ""
                    }`
                }
                aria-expanded={isOpen}
                aria-controls={
                    isOpen ? menuId : undefined
                }
                aria-label={
                    signedIn
                        ? `Account menu for ${user.firstName}`
                        : "Account menu"
                }
                disabled={isLoading}
                onClick={toggleMenu}
            >

                <UserRound
                    size={22}
                    strokeWidth={1.8}
                    aria-hidden="true"
                />

                <span className="navbar-account-label">

                    {accountLabel}

                    <ChevronDown
                        size={12}
                        aria-hidden="true"
                        className={
                            isOpen
                                ? "account-chevron rotated"
                                : "account-chevron"
                        }
                    />

                </span>

            </button>

            {isOpen && !isLoading && (

                <div
                    id={menuId}
                    className="navbar-account-dropdown"
                >

                    {signedIn ? (

                        <>

                            <div className="account-menu-header">

                                <div className="account-menu-avatar">

                                    <UserRound
                                        size={24}
                                        aria-hidden="true"
                                    />

                                </div>

                                <div className="account-menu-identity">

                                    <strong>
                                        {user.firstName}{" "}
                                        {user.lastName}
                                    </strong>

                                    <span className="account-menu-email">
                                        {user.email}
                                    </span>

                                    <span className="account-menu-role">
                                        {roleLabels[user.role]}
                                    </span>

                                </div>

                            </div>

                            <div className="account-menu-divider" />

                            <Link
                                to="/account"
                                className="account-menu-link"
                                onClick={closeMenu}
                            >

                                <UserRound
                                    size={18}
                                    aria-hidden="true"
                                />

                                My account

                            </Link>

                            {(isSeller || isAdmin) && (

                                <Link
                                    to="/seller/dashboard"
                                    className="account-menu-link"
                                    onClick={closeMenu}
                                >

                                    <Store
                                        size={18}
                                        aria-hidden="true"
                                    />

                                    Seller dashboard

                                </Link>

                            )}

                            {isAdmin && (

                                <Link
                                    to="/admin/dashboard"
                                    className="account-menu-link"
                                    onClick={closeMenu}
                                >

                                    <ShieldCheck
                                        size={18}
                                        aria-hidden="true"
                                    />

                                    Administrator dashboard

                                </Link>
                                
                            )}

                            <div className="account-menu-divider" />

                            {logoutError && (
                                <p
                                    className="account-menu-error"
                                    role="alert"
                                >
                                    {logoutError}
                                </p>
                            )}

                            <button
                                type="button"
                                className="account-menu-logout"
                                disabled={
                                    isSigningOut || isAuthenticating
                                }
                                onClick={handleLogout}
                            >
                                <LogOut
                                    size={18}
                                    aria-hidden="true"
                                />

                                {isSigningOut
                                    ? "Signing out..."
                                    : "Sign out"}
                            </button>

                        </>

                    ) : (

                        <>

                            <div className="account-menu-guest">

                                <strong>
                                    Welcome to ElectronicsHub
                                </strong>

                                <p>
                                    Sign in to manage your account.
                                </p>

                            </div>

                            <Link
                                to="/login"
                                className="account-menu-primary"
                                onClick={closeMenu}
                            >

                                <LogIn
                                    size={18}
                                    aria-hidden="true"
                                />

                                Sign in

                            </Link>

                            <Link
                                to="/register"
                                className="account-menu-register"
                                onClick={closeMenu}
                            >

                                <UserPlus
                                    size={17}
                                    aria-hidden="true"
                                />

                                Create an account

                            </Link>

                        </>

                    )}

                </div>

            )}

        </div>
    );
}
