
import {
    describe,
    it,
    expect
} from "vitest";

import {
    validateRegistration,
    getPasswordGuidance
} from "../../utils/authValidation.js";

const validForm = {
    firstName: "Frontend",
    lastName: "Customer",
    email: "frontend.customer@example.com",
    password: "ExamplePassword123!",
    confirmPassword: "ExamplePassword123!"
};

describe("Registration Form Validation", () => {

    it("accepts valid registration information", () => {

        expect(
            validateRegistration(validForm)
        ).toEqual({});
    });

    it("rejects missing first names", () => {

        const errors = validateRegistration({
            ...validForm,
            firstName: ""
        });

        expect(errors.firstName).toBeDefined();
    });

    it("rejects missing last names", () => {

        const errors = validateRegistration({
            ...validForm,
            lastName: "   "
        });

        expect(errors.lastName).toBeDefined();
    });

    it("rejects excessively long names", () => {

        const errors = validateRegistration({
            ...validForm,
            firstName: "a".repeat(101),
            lastName: "a".repeat(101)
        });

        expect(errors.firstName).toBeDefined();
        expect(errors.lastName).toBeDefined();
    });

    it("rejects missing email addresses", () => {

        const errors = validateRegistration({
            ...validForm,
            email: ""
        });

        expect(errors.email).toBeDefined();
    });

    it("rejects invalid email addresses", () => {

        const errors = validateRegistration({
            ...validForm,
            email: "invalid-email"
        });

        expect(errors.email).toBeDefined();
    });

    it("rejects short passwords", () => {

        const errors = validateRegistration({
            ...validForm,
            password: "short",
            confirmPassword: "short"
        });

        expect(errors.password).toBeDefined();
    });

    it("rejects oversized passwords", () => {

        const password = "a".repeat(1025);

        const errors = validateRegistration({
            ...validForm,
            password,
            confirmPassword: password
        });

        expect(errors.password).toBeDefined();
    });

    it("rejects mismatched passwords", () => {

        const errors = validateRegistration({
            ...validForm,
            confirmPassword: "DifferentPassword!"
        });

        expect(errors.confirmPassword).toBe(
            "Passwords do not match."
        );
    });

    it("rejects missing password confirmation", () => {

        const errors = validateRegistration({
            ...validForm,
            confirmPassword: ""
        });

        expect(
            errors.confirmPassword
        ).toBeDefined();
    });

    it("accepts Unicode passwords", () => {

        const password = "安全密码🔐ExamplePassword";

        const errors = validateRegistration({
            ...validForm,
            password,
            confirmPassword: password
        });

        expect(errors).toEqual({});
    });

    it("preserves significant password whitespace", () => {

        const errors = validateRegistration({
            ...validForm,
            password: " ExamplePassword123! ",
            confirmPassword: "ExamplePassword123!"
        });

        expect(
            errors.confirmPassword
        ).toBeDefined();
    });
});

describe("Password Length Guidance", () => {

    it("returns zero for empty passwords", () => {

        expect(
            getPasswordGuidance("").score
        ).toBe(0);
    });

    it("recognizes short passwords", () => {

        expect(
            getPasswordGuidance("short")
                .meetsMinimum
        ).toBe(false);
    });

    it("recognizes the minimum password length", () => {

        expect(
            getPasswordGuidance("a".repeat(15))
                .meetsMinimum
        ).toBe(true);
    });

    it("recognizes longer passwords", () => {

        expect(
            getPasswordGuidance("a".repeat(20))
                .score
        ).toBe(4);
    });

    it("rejects oversized passwords", () => {

        expect(
            getPasswordGuidance("a".repeat(1025))
                .meetsMinimum
        ).toBe(false);
    });
});
