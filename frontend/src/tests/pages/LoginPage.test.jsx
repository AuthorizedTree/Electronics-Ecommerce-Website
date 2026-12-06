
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
    Route
} from "react-router-dom";

import LoginPage from
    "../../pages/LoginPage.jsx";

import useAuth from
    "../../hooks/useAuth.js";

vi.mock("../../hooks/useAuth.js", () => ({
    default: vi.fn()
}));

const mockLogin = vi.fn();

const credentials = {
    email: "customer@example.com",
    password: "ExamplePassword123!"
};

function renderPage() {

    return render(
        <MemoryRouter initialEntries={["/login"]}>

            <Routes>

                <Route
                    path="/login"
                    element={<LoginPage />}
                />

                <Route
                    path="/"
                    element={<h1>Homepage</h1>}
                />

                <Route
                    path="/register"
                    element={<h1>Registration Page</h1>}
                />

            </Routes>

        </MemoryRouter>
    );
}

function fillForm(values = credentials) {

    fireEvent.change(
        screen.getByLabelText("Email address"),
        {
            target: {
                value: values.email
            }
        }
    );

    fireEvent.change(
        screen.getByLabelText("Password", {
            exact: true
        }),
        {
            target: {
                value: values.password
            }
        }
    );
}

function submitForm() {

    fireEvent.click(
        screen.getByRole("button", {
            name: "Sign in"
        })
    );
}

describe("Login Page", () => {

    beforeEach(() => {

        vi.resetAllMocks();

        useAuth.mockReturnValue({
            login: mockLogin,
            isAuthenticated: false,
            isAuthenticating: false,
            isLoading: false
        });
    });

    it("renders the login page", () => {

        renderPage();

        expect(
            screen.getByRole("heading", {
                name: "Welcome back"
            })
        ).toBeTruthy();
    });

    it("renders email and password fields", () => {

        renderPage();

        expect(
            screen.getByLabelText("Email address")
        ).toBeTruthy();

        expect(
            screen.getByLabelText("Password", {
                exact: true
            })
        ).toBeTruthy();
    });

    it("validates an empty login form", () => {

        renderPage();

        submitForm();

        expect(
            screen.getByText(
                "Email address is required."
            )
        ).toBeTruthy();

        expect(
            screen.getByText(
                "Password is required."
            )
        ).toBeTruthy();

        expect(
            mockLogin
        ).not.toHaveBeenCalled();
    });

    it("rejects invalid email addresses", () => {

        renderPage();

        fillForm({
            ...credentials,
            email: "invalid-email"
        });

        submitForm();

        expect(
            screen.getByText(
                "Enter a valid email address."
            )
        ).toBeTruthy();

        expect(
            mockLogin
        ).not.toHaveBeenCalled();
    });

    it("supports password visibility toggling", () => {

        renderPage();

        const input = screen.getByLabelText(
            "Password",
            { exact: true }
        );

        expect(input.type).toBe("password");

        fireEvent.click(
            screen.getByRole("button", {
                name: "Show password"
            })
        );

        expect(input.type).toBe("text");

        fireEvent.click(
            screen.getByRole("button", {
                name: "Hide password"
            })
        );

        expect(input.type).toBe("password");
    });

    it("submits valid login credentials", async () => {

        mockLogin.mockResolvedValue({
            user: {
                id: "test-user-id",
                role: "CUSTOMER"
            }
        });

        renderPage();

        fillForm();

        submitForm();

        await waitFor(() => {

            expect(
                mockLogin
            ).toHaveBeenCalledWith(credentials);

            expect(
                screen.getByLabelText("Password", {
                    exact: true
                }).value
            ).toBe("");
        });
    });

    it("normalizes email addresses before submission", async () => {

        mockLogin.mockResolvedValue({});

        renderPage();

        fillForm({
            ...credentials,
            email: " CUSTOMER@EXAMPLE.COM "
        });

        submitForm();

        await waitFor(() => {

            expect(
                mockLogin
            ).toHaveBeenCalledWith(credentials);

            expect(
                screen.getByLabelText("Password", {
                    exact: true
                }).value
            ).toBe("");
        });
    });

    it("preserves password whitespace", async () => {

        const password = " ExamplePassword123! ";

        mockLogin.mockResolvedValue({});

        renderPage();

        fillForm({
            ...credentials,
            password
        });

        submitForm();

        await waitFor(() => {

            expect(
                mockLogin
            ).toHaveBeenCalledWith({
                email: credentials.email,
                password
            });

            expect(
                screen.getByLabelText("Password", {
                    exact: true
                }).value
            ).toBe("");
        });
    });

    it("displays invalid credential errors", async () => {

        mockLogin.mockRejectedValue({
            response: {
                status: 401
            }
        });

        renderPage();

        fillForm();

        submitForm();

        const alert =
            await screen.findByRole("alert");

        expect(alert.textContent).toBe(
            "Invalid email or password."
        );
    });

    it("displays network errors", async () => {

        mockLogin.mockRejectedValue({
            code: "ERR_NETWORK"
        });

        renderPage();

        fillForm();

        submitForm();

        const alert =
            await screen.findByRole("alert");

        expect(alert.textContent).toContain(
            "Unable to connect to the server"
        );
    });

    it("displays rate limiting errors", async () => {

        mockLogin.mockRejectedValue({
            response: {
                status: 429
            }
        });

        renderPage();

        fillForm();

        submitForm();

        const alert =
            await screen.findByRole("alert");

        expect(alert.textContent).toContain(
            "Too many attempts"
        );
    });

    it("displays backend field validation errors", async () => {

        mockLogin.mockRejectedValue({
            response: {
                status: 400,
                data: {
                    errors: [
                        {
                            field: "email",
                            message: "Invalid email address."
                        }
                    ]
                }
            }
        });

        renderPage();

        fillForm();

        submitForm();

        expect(
            await screen.findByText(
                "Invalid email address."
            )
        ).toBeTruthy();
    });

    it("disables form submission while authenticating", () => {

        useAuth.mockReturnValue({
            login: mockLogin,
            isAuthenticated: false,
            isAuthenticating: true,
            isLoading: false
        });

        renderPage();

        const button =
            screen.getByRole("button", {
                name: "Signing in..."
            });

        expect(button.disabled).toBe(true);
    });

    it("displays session verification loading state", () => {

        useAuth.mockReturnValue({
            login: mockLogin,
            isAuthenticated: false,
            isAuthenticating: false,
            isLoading: true
        });

        renderPage();

        expect(
            screen.getByRole("status").textContent
        ).toContain(
            "Checking your session"
        );
    });

    it("redirects already authenticated users", async () => {

        useAuth.mockReturnValue({
            login: mockLogin,
            isAuthenticated: true,
            isAuthenticating: false,
            isLoading: false
        });

        renderPage();

        expect(
            await screen.findByRole("heading", {
                name: "Homepage"
            })
        ).toBeTruthy();
    });

    it("navigates to the registration page", async () => {

        renderPage();

        fireEvent.click(
            screen.getByRole("link", {
                name: "Create account"
            })
        );

        expect(
            await screen.findByRole("heading", {
                name: "Registration Page"
            })
        ).toBeTruthy();
    });

    it("supports returning to the homepage", async () => {

        renderPage();

        fireEvent.click(
            screen.getByRole("link", {
                name: "Return to homepage"
            })
        );

        expect(
            await screen.findByRole("heading", {
                name: "Homepage"
            })
        ).toBeTruthy();
    });

    it("redirects when authentication state changes", async () => {

        const view = renderPage();

        useAuth.mockReturnValue({
            login: mockLogin,
            isAuthenticated: true,
            isAuthenticating: false,
            isLoading: false
        });

        view.rerender(
            <MemoryRouter initialEntries={["/login"]}>

                <Routes>

                    <Route
                        path="/login"
                        element={<LoginPage />}
                    />

                    <Route
                        path="/"
                        element={<h1>Homepage</h1>}
                    />

                </Routes>

            </MemoryRouter>
        );

        expect(
            await screen.findByRole("heading", {
                name: "Homepage"
            })
        ).toBeTruthy();
    });

    it("redirects authenticated users to the originally requested page", async () => {

        useAuth.mockReturnValue({
            login: mockLogin,
            isAuthenticated: true,
            isAuthenticating: false,
            isLoading: false
        });

        render(

            <MemoryRouter
                initialEntries={[
                    {
                        pathname: "/login",
                        state: {
                            from: {
                                pathname: "/account",
                                search: "",
                                hash: ""
                            }
                        }
                    }
                ]}
            >

                <Routes>

                    <Route
                        path="/login"
                        element={<LoginPage />}
                    />

                    <Route
                        path="/account"
                        element={<h1>Account Page</h1>}
                    />

                    <Route
                        path="/"
                        element={<h1>Homepage</h1>}
                    />

                </Routes>

            </MemoryRouter>
        );

        expect(
            await screen.findByRole("heading", {
                name: "Account Page"
            })
        ).toBeTruthy();
    });

    it("falls back to the homepage for unsafe redirect destinations", async () => {

        useAuth.mockReturnValue({
            login: mockLogin,
            isAuthenticated: true,
            isAuthenticating: false,
            isLoading: false
        });

        render(

            <MemoryRouter
                initialEntries={[
                    {
                        pathname: "/login",
                        state: {
                            from: {
                                pathname:
                                    "https://external.example"
                            }
                        }
                    }
                ]}
            >

                <Routes>

                    <Route
                        path="/login"
                        element={<LoginPage />}
                    />

                    <Route
                        path="/"
                        element={<h1>Homepage</h1>}
                    />

                </Routes>

            </MemoryRouter>
        );

        expect(
            await screen.findByRole("heading", {
                name: "Homepage"
            })
        ).toBeTruthy();
    });

});
