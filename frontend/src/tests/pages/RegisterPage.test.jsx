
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
    MemoryRouter
} from "react-router-dom";

import RegisterPage from
    "../../pages/RegisterPage.jsx";

import useAuth from
    "../../hooks/useAuth.js";

vi.mock("../../hooks/useAuth.js", () => ({
    default: vi.fn()
}));

const mockRegister = vi.fn();

const validForm = {
    firstName: "Frontend",
    lastName: "Customer",
    email: "frontend.customer@example.com",
    password: "ExamplePassword123!",
    confirmPassword: "ExamplePassword123!"
};

function renderPage() {

    return render(
        <MemoryRouter>
            <RegisterPage />
        </MemoryRouter>
    );
}

function fillForm(values = validForm) {

    const fields = [
        ["First name", "firstName"],
        ["Last name", "lastName"],
        ["Email address", "email"],
        ["Password", "password"],
        ["Confirm password", "confirmPassword"]
    ];

    for (const [label, field] of fields) {

        fireEvent.change(
            screen.getByLabelText(label, {
                exact: true
            }),
            {
                target: {
                    value: values[field]
                }
            }
        );
    }
}

function submitForm() {

    fireEvent.click(
        screen.getByRole("button", {
            name: "Create account"
        })
    );
}

describe("Registration Page", () => {

    beforeEach(() => {

        vi.resetAllMocks();

        useAuth.mockReturnValue({
            register: mockRegister,
            isAuthenticated: false,
            isAuthenticating: false,
            isLoading: false
        });
    });

    it("renders the registration page", () => {

        renderPage();

        expect(
            screen.getByRole("heading", {
                name: "Create your account"
            })
        ).toBeTruthy();
    });

    it("renders all five registration fields", () => {

        renderPage();

        const labels = [
            "First name",
            "Last name",
            "Email address",
            "Password",
            "Confirm password"
        ];

        for (const label of labels) {

            expect(
                screen.getByLabelText(label, {
                    exact: true
                })
            ).toBeTruthy();
        }
    });

    it("validates an empty registration form", () => {

        renderPage();

        submitForm();

        expect(
            screen.getByText(
                "First name is required."
            )
        ).toBeTruthy();

        expect(
            screen.getByText(
                "Email address is required."
            )
        ).toBeTruthy();

        expect(
            mockRegister
        ).not.toHaveBeenCalled();
    });

    it("rejects mismatched passwords", () => {

        renderPage();

        fillForm({
            ...validForm,
            confirmPassword: "DifferentPassword!"
        });

        submitForm();

        expect(
            screen.getByText(
                "Passwords do not match."
            )
        ).toBeTruthy();

        expect(
            mockRegister
        ).not.toHaveBeenCalled();
    });

    it("supports password visibility toggling", () => {

        renderPage();

        const passwordInput =
            screen.getByLabelText(
                "Password",
                { exact: true }
            );

        expect(passwordInput.type).toBe(
            "password"
        );

        fireEvent.click(
            screen.getByRole("button", {
                name: "Show password",
                exact: true
            })
        );

        expect(passwordInput.type).toBe("text");

        fireEvent.click(
            screen.getByRole("button", {
                name: "Hide password",
                exact: true
            })
        );

        expect(passwordInput.type).toBe(
            "password"
        );
    });

    it("supports confirmation password visibility", () => {

        renderPage();

        const confirmationInput =
            screen.getByLabelText(
                "Confirm password",
                { exact: true }
            );

        fireEvent.click(
            screen.getByRole("button", {
                name: "Show confirmed password"
            })
        );

        expect(
            confirmationInput.type
        ).toBe("text");
    });

    it("registers valid customer information", async () => {

        mockRegister.mockResolvedValue({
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
                mockRegister
            ).toHaveBeenCalledWith({
                firstName: validForm.firstName,
                lastName: validForm.lastName,
                email: validForm.email,
                password: validForm.password
            });
        });

        expect(
            await screen.findByText(
                "Account created successfully!"
            )
        ).toBeTruthy();
    });

    it("normalizes registration information", async () => {

        mockRegister.mockResolvedValue({});

        renderPage();

        fillForm({
            ...validForm,
            firstName: " Frontend ",
            lastName: " Customer ",
            email: "FRONTEND.CUSTOMER@EXAMPLE.COM"
        });

        submitForm();

        await waitFor(() => {

            expect(
                mockRegister
            ).toHaveBeenCalledWith({
                firstName: "Frontend",
                lastName: "Customer",
                email: "frontend.customer@example.com",
                password: validForm.password
            });
        });

        await screen.findByText(
            "Account created successfully!"
        );
    });

    it("displays duplicate account errors", async () => {

        mockRegister.mockRejectedValue({
            response: {
                status: 409
            }
        });

        renderPage();

        fillForm();

        submitForm();

        const alert =
            await screen.findByRole("alert");

        expect(alert.textContent).toContain(
            "Unable to complete the request"
        );
    });

    it("displays backend field validation errors", async () => {

        mockRegister.mockRejectedValue({
            response: {
                status: 400,

                data: {
                    errors: [
                        {
                            field: "email",
                            message:
                                "Invalid email address."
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

    it("disables submission while authenticating", () => {

        useAuth.mockReturnValue({
            register: mockRegister,
            isAuthenticated: false,
            isAuthenticating: true,
            isLoading: false
        });

        renderPage();

        const button =
            screen.getByRole("button", {
                name: "Creating account..."
            });

        expect(button.disabled).toBe(true);
    });

    it("shows a message while checking the session", () => {

        useAuth.mockReturnValue({
            register: mockRegister,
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

    it("prevents signed-in users from registering again", () => {

        useAuth.mockReturnValue({
            register: mockRegister,
            isAuthenticated: true,
            isAuthenticating: false,
            isLoading: false
        });

        renderPage();

        expect(
            screen.getByText(
                "You are already signed in"
            )
        ).toBeTruthy();

        expect(
            screen.queryByRole("button", {
                name: "Create account"
            })
        ).toBeNull();
    });
});
