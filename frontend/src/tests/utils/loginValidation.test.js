
import {
    describe,
    it,
    expect
} from "vitest";

import {
    validateLogin
} from "../../utils/authValidation.js";

const validForm = {
    email: "customer@example.com",
    password: "ExamplePassword123!"
};

describe("Login Form Validation", () => {

    it("accepts valid login information", () => {

        expect(
            validateLogin(validForm)
        ).toEqual({});
    });

    it("rejects missing email addresses", () => {

        const errors = validateLogin({
            ...validForm,
            email: ""
        });

        expect(errors.email).toBe(
            "Email address is required."
        );
    });

    it("rejects whitespace-only email addresses", () => {

        const errors = validateLogin({
            ...validForm,
            email: "   "
        });

        expect(errors.email).toBeDefined();
    });

    it("rejects invalid email addresses", () => {

        const errors = validateLogin({
            ...validForm,
            email: "invalid-email"
        });

        expect(errors.email).toBeDefined();
    });

    it("rejects oversized email addresses", () => {

        const errors = validateLogin({
            ...validForm,
            email: "a".repeat(255) + "@example.com"
        });

        expect(errors.email).toBeDefined();
    });

    it("rejects empty passwords", () => {

        const errors = validateLogin({
            ...validForm,
            password: ""
        });

        expect(errors.password).toBe(
            "Password is required."
        );
    });

    it("accepts passwords below registration minimum", () => {

        expect(
            validateLogin({
                ...validForm,
                password: "short"
            })
        ).toEqual({});
    });

    it("rejects excessively large passwords", () => {

        const errors = validateLogin({
            ...validForm,
            password: "a".repeat(1025)
        });

        expect(errors.password).toBeDefined();
    });

    it("accepts Unicode passwords", () => {

        expect(
            validateLogin({
                ...validForm,
                password: "安全密码🔐ExamplePassword"
            })
        ).toEqual({});
    });

    it("accepts significant password whitespace", () => {

        expect(
            validateLogin({
                ...validForm,
                password: " ExamplePassword123! "
            })
        ).toEqual({});
    });

    it("accepts email addresses with surrounding whitespace", () => {

        expect(
            validateLogin({
                ...validForm,
                email: " customer@example.com "
            })
        ).toEqual({});
    });

    it("rejects passwords exceeding the UTF-8 byte limit", () => {

        const errors = validateLogin({
            ...validForm,
            password: "🔐".repeat(257)
        });

        expect(errors.password).toBeDefined();
    });
});
