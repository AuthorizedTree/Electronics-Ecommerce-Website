
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
    loginSchema
} from "../../validators/authValidator.js";

const validLogin = {
    email: "customer@example.com",
    password: "ExamplePassword123!"
};

describe("Login Validation", () => {

    it("accepts valid login credentials", () => {
        const result =
            loginSchema.safeParse(validLogin);

        assert.equal(result.success, true);
    });

    it("normalizes email addresses", () => {
        const result = loginSchema.parse({
            ...validLogin,
            email: " CUSTOMER@EXAMPLE.COM "
        });

        assert.equal(
            result.email,
            "customer@example.com"
        );
    });

    it("rejects invalid email addresses", () => {
        const result = loginSchema.safeParse({
            ...validLogin,
            email: "invalid-email"
        });

        assert.equal(result.success, false);
    });

    it("rejects empty passwords", () => {
        const result = loginSchema.safeParse({
            ...validLogin,
            password: ""
        });

        assert.equal(result.success, false);
    });

    it("rejects missing credentials", () => {
        const result = loginSchema.safeParse({});

        assert.equal(result.success, false);
    });

    it("rejects excessively large passwords", () => {
        const result = loginSchema.safeParse({
            ...validLogin,
            password: "a".repeat(1025)
        });

        assert.equal(result.success, false);
    });

    it("rejects non-string passwords", () => {
        const result = loginSchema.safeParse({
            ...validLogin,
            password: 123456
        });

        assert.equal(result.success, false);
    });

    it("rejects unexpected role properties", () => {
        const result = loginSchema.safeParse({
            ...validLogin,
            role: "ADMIN"
        });

        assert.equal(result.success, false);
    });

    it("preserves password whitespace", () => {
        const password = " ExamplePassword123! ";

        const result = loginSchema.parse({
            ...validLogin,
            password
        });

        assert.equal(result.password, password);
    });

    it("accepts existing passwords below registration minimum", () => {
        const result = loginSchema.safeParse({
            ...validLogin,
            password: "OldPassword!"
        });

        assert.equal(result.success, true);
    });

    it("accepts Unicode passwords", () => {
        const result = loginSchema.safeParse({
            ...validLogin,
            password: "Secure密码🔐Example123!"
        });

        assert.equal(result.success, true);
    });

    it("rejects empty email addresses", () => {
        const result = loginSchema.safeParse({
            ...validLogin,
            email: ""
        });

        assert.equal(result.success, false);
    });
});
