
import {
    describe,
    it,
    expect,
    vi,
    beforeEach
} from "vitest";

import {
    render,
    screen,
    fireEvent,
    waitFor
} from "@testing-library/react";

import {
    MemoryRouter,
    Routes,
    Route,
    Link
} from "react-router-dom";

import AccountMenu from
    "../../components/auth/AccountMenu.jsx";

import useAuth from
    "../../hooks/useAuth.js";

vi.mock("../../hooks/useAuth.js", () => ({
    default: vi.fn()
}));

const mockUser = {
    id: "test-user-id",
    firstName: "Test",
    lastName: "Customer",
    email: "customer@example.com",
    role: "CUSTOMER",
    isActive: true
};

const mockLogout = vi.fn();

function setGuest() {

    useAuth.mockReturnValue({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        isCustomer: false,
        isSeller: false,
        isAdmin: false,
        logout: mockLogout,
        isSigningOut: false,
        isAuthenticating: false,
    });
    
}

function setRole(role) {

    useAuth.mockReturnValue({
        user: {
            ...mockUser,
            role
        },
        isAuthenticated: true,
        isLoading: false,
        isCustomer: role === "CUSTOMER",
        isSeller: role === "SELLER",
        isAdmin: role === "ADMIN",
        logout: mockLogout,
        isSigningOut: false,
        isAuthenticating: false,
    });
}

function renderMenu() {

    return render(

        <MemoryRouter initialEntries={["/"]}>

            <AccountMenu />

            <div data-testid="outside-element">
                Outside dropdown
            </div>

            <Link to="/products">
                Browse products
            </Link>

            <Routes>

                <Route
                    path="/"
                    element={<h1>Homepage</h1>}
                />

                <Route
                    path="/login"
                    element={<h1>Login Page</h1>}
                />

                <Route
                    path="/register"
                    element={<h1>Registration Page</h1>}
                />

                <Route
                    path="/account"
                    element={<h1>Account Page</h1>}
                />

                <Route
                    path="/products"
                    element={<h1>Products Page</h1>}
                />

                <Route
                    path="/seller/dashboard"
                    element={<h1>Seller Dashboard</h1>}
                />

                <Route
                    path="/admin/dashboard"
                    element={<h1>Admin Dashboard</h1>}
                />

            </Routes>

        </MemoryRouter>
    );
}

function getTrigger() {

    return screen.getByRole("button", {
        name: /account menu/i
    });
}

function openMenu() {

    fireEvent.click(getTrigger());
}

describe("Navbar Account Menu", () => {

    beforeEach(() => {

        vi.resetAllMocks();

        setGuest();
    });

    it("renders the guest account button", () => {

        renderMenu();

        expect(
            getTrigger()
        ).toBeTruthy();

        expect(
            screen.getByText("Account", {
                exact: true
            })
        ).toBeTruthy();
    });

    it("starts with the dropdown closed", () => {

        renderMenu();

        expect(
            screen.queryByRole("link", {
                name: "Sign in"
            })
        ).toBeNull();

        expect(
            getTrigger().getAttribute(
                "aria-expanded"
            )
        ).toBe("false");
    });

    it("opens the dropdown when clicked", () => {

        renderMenu();

        openMenu();

        expect(
            screen.getByRole("link", {
                name: "Sign in"
            })
        ).toBeTruthy();

        expect(
            getTrigger().getAttribute(
                "aria-expanded"
            )
        ).toBe("true");
    });

    it("displays registration navigation for guests", () => {

        renderMenu();

        openMenu();

        expect(
            screen.getByRole("link", {
                name: "Create an account"
            })
        ).toBeTruthy();
    });

    it("closes the dropdown when clicked again", () => {

        renderMenu();

        openMenu();

        fireEvent.click(getTrigger());

        expect(
            screen.queryByRole("link", {
                name: "Sign in"
            })
        ).toBeNull();
    });

    it("closes when clicking outside", () => {

        renderMenu();

        openMenu();

        fireEvent.pointerDown(
            screen.getByTestId("outside-element")
        );

        expect(
            getTrigger().getAttribute(
                "aria-expanded"
            )
        ).toBe("false");
    });

    it("closes when pressing Escape", () => {

        renderMenu();

        openMenu();

        fireEvent.keyDown(document, {
            key: "Escape"
        });

        expect(
            getTrigger().getAttribute(
                "aria-expanded"
            )
        ).toBe("false");
    });

    it("restores button focus after pressing Escape", () => {

        renderMenu();

        openMenu();

        screen.getByRole("link", {
            name: "Sign in"
        }).focus();

        fireEvent.keyDown(document, {
            key: "Escape"
        });

        expect(
            document.activeElement
        ).toBe(getTrigger());
    });

    it("navigates guests to the login page", async () => {

        renderMenu();

        openMenu();

        fireEvent.click(
            screen.getByRole("link", {
                name: "Sign in"
            })
        );

        expect(
            await screen.findByRole("heading", {
                name: "Login Page"
            })
        ).toBeTruthy();

        expect(
            getTrigger().getAttribute(
                "aria-expanded"
            )
        ).toBe("false");
    });

    it("navigates guests to registration", async () => {

        renderMenu();

        openMenu();

        fireEvent.click(
            screen.getByRole("link", {
                name: "Create an account"
            })
        );

        expect(
            await screen.findByRole("heading", {
                name: "Registration Page"
            })
        ).toBeTruthy();
    });

    it("displays a personalized greeting", () => {

        setRole("CUSTOMER");

        renderMenu();

        expect(
            screen.getByText("Hi, Test")
        ).toBeTruthy();
    });

    it("displays authenticated user information", () => {

        setRole("CUSTOMER");

        renderMenu();

        openMenu();

        expect(
            screen.getByText("Test Customer")
        ).toBeTruthy();

        expect(
            screen.getByText(mockUser.email)
        ).toBeTruthy();

        expect(
            screen.getByText("Customer account")
        ).toBeTruthy();
    });

    it("displays account navigation for customers", () => {

        setRole("CUSTOMER");

        renderMenu();

        openMenu();

        expect(
            screen.getByRole("link", {
                name: "My account"
            })
        ).toBeTruthy();
    });

    it("hides guest navigation from authenticated users", () => {

        setRole("CUSTOMER");

        renderMenu();

        openMenu();

        expect(
            screen.queryByRole("link", {
                name: "Sign in"
            })
        ).toBeNull();

        expect(
            screen.queryByRole("link", {
                name: "Create an account"
            })
        ).toBeNull();
    });

    it("hides elevated dashboard links from customers", () => {

        setRole("CUSTOMER");

        renderMenu();

        openMenu();

        expect(
            screen.queryByRole("link", {
                name: "Seller dashboard"
            })
        ).toBeNull();

        expect(
            screen.queryByRole("link", {
                name: "Administrator dashboard"
            })
        ).toBeNull();
    });

    it("displays the seller dashboard for sellers", () => {

        setRole("SELLER");

        renderMenu();

        openMenu();

        expect(
            screen.getByRole("link", {
                name: "Seller dashboard"
            })
        ).toBeTruthy();

        expect(
            screen.queryByRole("link", {
                name: "Administrator dashboard"
            })
        ).toBeNull();
    });

    it("displays both dashboards for administrators", () => {

        setRole("ADMIN");

        renderMenu();

        openMenu();

        expect(
            screen.getByRole("link", {
                name: "Seller dashboard"
            })
        ).toBeTruthy();

        expect(
            screen.getByRole("link", {
                name: "Administrator dashboard"
            })
        ).toBeTruthy();
    });

    it("navigates authenticated users to their account", async () => {

        setRole("CUSTOMER");

        renderMenu();

        openMenu();

        fireEvent.click(
            screen.getByRole("link", {
                name: "My account"
            })
        );

        expect(
            await screen.findByRole("heading", {
                name: "Account Page"
            })
        ).toBeTruthy();
    });

    it("navigates administrators to their dashboard", async () => {

        setRole("ADMIN");

        renderMenu();

        openMenu();

        fireEvent.click(
            screen.getByRole("link", {
                name: "Administrator dashboard"
            })
        );

        expect(
            await screen.findByRole("heading", {
                name: "Admin Dashboard"
            })
        ).toBeTruthy();
    });

    it("disables the menu during session verification", () => {

        useAuth.mockReturnValue({
            user: null,
            isAuthenticated: false,
            isLoading: true,
            isCustomer: false,
            isSeller: false,
            isAdmin: false
        });

        renderMenu();

        expect(
            getTrigger().disabled
        ).toBe(true);
    });

    it("closes automatically when the route changes", async () => {

        renderMenu();

        openMenu();

        fireEvent.click(
            screen.getByRole("link", {
                name: "Browse products"
            })
        );

        expect(
            await screen.findByRole("heading", {
                name: "Products Page"
            })
        ).toBeTruthy();

        expect(
            getTrigger().getAttribute(
                "aria-expanded"
            )
        ).toBe("false");
    });

    it("displays sign out for authenticated users", () => {

        setRole("CUSTOMER");

        renderMenu();

        openMenu();

        expect(
            screen.getByRole("button", {
                name: "Sign out"
            })
        ).toBeTruthy();
    });

    it("hides sign out from unauthenticated visitors", () => {

        setGuest();

        renderMenu();

        openMenu();

        expect(
            screen.queryByRole("button", {
                name: "Sign out"
            })
        ).toBeNull();
    });

    it("calls logout and closes the menu", async () => {

        setRole("CUSTOMER");

        mockLogout.mockResolvedValue(true);

        renderMenu();

        openMenu();

        fireEvent.click(
            screen.getByRole("button", {
                name: "Sign out"
            })
        );

        expect(
            mockLogout
        ).toHaveBeenCalledTimes(1);

        await waitFor(() => {

            expect(
                getTrigger().getAttribute("aria-expanded")
            ).toBe("false");
        });
    });

    it("displays errors when logout fails", async () => {

        setRole("CUSTOMER");

        mockLogout.mockRejectedValue(
            new Error("Network failure")
        );

        renderMenu();

        openMenu();

        fireEvent.click(
            screen.getByRole("button", {
                name: "Sign out"
            })
        );

        const alert = await screen.findByRole("alert");

        expect(alert.textContent).toContain(
            "Unable to sign out"
        );
    });

    it("disables sign out while logout is running", () => {

        setRole("CUSTOMER");

        useAuth.mockReturnValue({
            ...useAuth(),
            isSigningOut: true
        });

        renderMenu();

        openMenu();

        expect(
            screen.getByRole("button", {
                name: "Signing out..."
            }).disabled
        ).toBe(true);
    });

});
