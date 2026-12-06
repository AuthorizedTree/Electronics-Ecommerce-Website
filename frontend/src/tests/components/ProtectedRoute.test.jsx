
import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from "vitest";

import {
    render,
    screen
} from "@testing-library/react";

import {
    MemoryRouter,
    Routes,
    Route,
    useLocation
} from "react-router-dom";

import ProtectedRoute from
    "../../components/auth/ProtectedRoute.jsx";

import useAuth from "../../hooks/useAuth.js";

vi.mock("../../hooks/useAuth.js", () => ({
    default: vi.fn()
}));

function MockLoginPage() {

    const location = useLocation();

    return (
        <>

            <h1>Login Page</h1>

            <p data-testid="redirect-destination">

                {JSON.stringify(
                    location.state?.from
                )}

            </p>

        </>
    );
}

function renderProtectedPage({
    path = "/account",
    allowedRoles = [
        "CUSTOMER",
        "SELLER",
        "ADMIN"
    ]
} = {}) {

    return render(

        <MemoryRouter initialEntries={[path]}>

            <Routes>

                <Route
                    path="/login"
                    element={<MockLoginPage />}
                />

                <Route
                    path="/access-denied"
                    element={<h1>Access denied</h1>}
                />

                <Route
                    element={
                        <ProtectedRoute
                            allowedRoles={allowedRoles}
                        />
                    }
                >

                    <Route
                        path="/account"
                        element={<h1>Account Page</h1>}
                    />

                    <Route
                        path="/seller/dashboard"
                        element={<h1>Seller Dashboard</h1>}
                    />

                    <Route
                        path="/admin/dashboard"
                        element={<h1>Admin Dashboard</h1>}
                    />

                </Route>

            </Routes>

        </MemoryRouter>
    );
}

function setAuthenticatedRole(role) {

    useAuth.mockReturnValue({
        user: {
            id: "test-user-id",
            firstName: "Test",
            role
        },
        isAuthenticated: true,
        isLoading: false
    });
}

describe("Protected Routes", () => {

    beforeEach(() => {

        vi.resetAllMocks();

        useAuth.mockReturnValue({
            user: null,
            isAuthenticated: false,
            isLoading: false
        });
    });

    it("displays loading state during session verification", () => {

        useAuth.mockReturnValue({
            user: null,
            isAuthenticated: false,
            isLoading: true
        });

        renderProtectedPage();

        expect(
            screen.getByRole("status").textContent
        ).toContain("Checking your session");

        expect(
            screen.queryByText("Account Page")
        ).toBeNull();
    });

    it("redirects unauthenticated users to login", async () => {

        renderProtectedPage();

        expect(
            await screen.findByText("Login Page")
        ).toBeTruthy();
    });

    it("does not render protected content for guests", async () => {

        renderProtectedPage();

        await screen.findByText("Login Page");

        expect(
            screen.queryByText("Account Page")
        ).toBeNull();
    });

    it("preserves the originally requested pathname", async () => {

        renderProtectedPage({
            path: "/seller/dashboard"
        });

        await screen.findByText("Login Page");

        const destination = JSON.parse(
            screen.getByTestId(
                "redirect-destination"
            ).textContent
        );

        expect(destination.pathname).toBe(
            "/seller/dashboard"
        );
    });

    it("preserves query parameters and URL fragments", async () => {

        renderProtectedPage({
            path: "/account?tab=settings#security"
        });

        await screen.findByText("Login Page");

        const destination = JSON.parse(
            screen.getByTestId(
                "redirect-destination"
            ).textContent
        );

        expect(destination).toEqual({
            pathname: "/account",
            search: "?tab=settings",
            hash: "#security"
        });
    });

    it("allows authenticated customers to access their account", () => {

        setAuthenticatedRole("CUSTOMER");

        renderProtectedPage();

        expect(
            screen.getByText("Account Page")
        ).toBeTruthy();
    });

    it("rejects customers from seller pages", async () => {

        setAuthenticatedRole("CUSTOMER");

        renderProtectedPage({
            path: "/seller/dashboard",
            allowedRoles: ["SELLER", "ADMIN"]
        });

        expect(
            await screen.findByText("Access denied")
        ).toBeTruthy();

        expect(
            screen.queryByText("Seller Dashboard")
        ).toBeNull();
    });

    it("rejects customers from administrator pages", async () => {

        setAuthenticatedRole("CUSTOMER");

        renderProtectedPage({
            path: "/admin/dashboard",
            allowedRoles: ["ADMIN"]
        });

        expect(
            await screen.findByText("Access denied")
        ).toBeTruthy();
    });

    it("allows sellers to access seller pages", () => {

        setAuthenticatedRole("SELLER");

        renderProtectedPage({
            path: "/seller/dashboard",
            allowedRoles: ["SELLER", "ADMIN"]
        });

        expect(
            screen.getByText("Seller Dashboard")
        ).toBeTruthy();
    });

    it("rejects sellers from administrator pages", async () => {

        setAuthenticatedRole("SELLER");

        renderProtectedPage({
            path: "/admin/dashboard",
            allowedRoles: ["ADMIN"]
        });

        expect(
            await screen.findByText("Access denied")
        ).toBeTruthy();
    });

    it("allows administrators to access admin pages", () => {

        setAuthenticatedRole("ADMIN");

        renderProtectedPage({
            path: "/admin/dashboard",
            allowedRoles: ["ADMIN"]
        });

        expect(
            screen.getByText("Admin Dashboard")
        ).toBeTruthy();
    });

    it("allows administrators to access seller pages", () => {

        setAuthenticatedRole("ADMIN");

        renderProtectedPage({
            path: "/seller/dashboard",
            allowedRoles: ["SELLER", "ADMIN"]
        });

        expect(
            screen.getByText("Seller Dashboard")
        ).toBeTruthy();
    });

    it("rejects unknown roles from restricted pages", async () => {

        setAuthenticatedRole("SUPERADMIN");

        renderProtectedPage({
            path: "/admin/dashboard",
            allowedRoles: ["ADMIN"]
        });

        expect(
            await screen.findByText("Access denied")
        ).toBeTruthy();
    });

    it("rejects missing authenticated user information", async () => {

        useAuth.mockReturnValue({
            user: null,
            isAuthenticated: true,
            isLoading: false
        });

        renderProtectedPage();

        expect(
            await screen.findByText("Login Page")
        ).toBeTruthy();
    });

    it("supports authenticated routes without role restrictions", () => {

        setAuthenticatedRole("CUSTOMER");

        renderProtectedPage({
            allowedRoles: []
        });

        expect(
            screen.getByText("Account Page")
        ).toBeTruthy();
    });
});
