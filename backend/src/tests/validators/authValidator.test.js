
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
    registerSchema
} from "../../validators/authValidator.js";

const validUser = {
    firstName: "Test",
    lastName: "Customer",
    email: "customer@example.com",
    password: "ExamplePassword123!"
};

describe("Registration Validation", () => {

    it("accepts valid registration information", () => {
        const result =
            registerSchema.safeParse(validUser);

        assert.equal(result.success, true);
    });

    it("normalizes email addresses", () => {
        const result = registerSchema.parse({
            ...validUser,
            email: "  CUSTOMER@EXAMPLE.COM  "
        });

        assert.equal(
            result.email,
            "customer@example.com"
        );
    });

    it("trims first and last names", () => {
        const result = registerSchema.parse({
            ...validUser,
            firstName: "  Test  ",
            lastName: "  Customer  "
        });

        assert.equal(result.firstName, "Test");
        assert.equal(result.lastName, "Customer");
    });

    it("rejects an empty first name", () => {
        const result = registerSchema.safeParse({
            ...validUser,
            firstName: ""
        });

        assert.equal(result.success, false);
    });

    it("rejects an empty last name", () => {
        const result = registerSchema.safeParse({
            ...validUser,
            lastName: ""
        });

        assert.equal(result.success, false);
    });

    it("rejects invalid email addresses", () => {
        const result = registerSchema.safeParse({
            ...validUser,
            email: "invalid-email"
        });

        assert.equal(result.success, false);
    });

    it("rejects passwords shorter than 15 characters", () => {
        const result = registerSchema.safeParse({
            ...validUser,
            password: "ShortPassword"
        });

        assert.equal(result.success, false);
    });

    it("rejects excessively large passwords", () => {
        const result = registerSchema.safeParse({
            ...validUser,
            password: "a".repeat(1025)
        });

        assert.equal(result.success, false);
    });

    it("rejects administrator role assignment", () => {
        const result = registerSchema.safeParse({
            ...validUser,
            role: "ADMIN"
        });

        assert.equal(result.success, false);
    });

    it("rejects seller role assignment", () => {
        const result = registerSchema.safeParse({
            ...validUser,
            role: "SELLER"
        });

        assert.equal(result.success, false);
    });

    it("rejects unexpected account properties", () => {
        const result = registerSchema.safeParse({
            ...validUser,
            emailVerified: true
        });

        assert.equal(result.success, false);
    });

    it("rejects missing required fields", () => {
        const result = registerSchema.safeParse({
            email: "customer@example.com"
        });

        assert.equal(result.success, false);
    });

    it("preserves password whitespace", () => {
        const password = "  ExamplePassword123!  ";

        const result = registerSchema.parse({
            ...validUser,
            password
        });

        assert.equal(result.password, password);
    });

    it("accepts Unicode passwords", () => {
        const result = registerSchema.safeParse({
            ...validUser,
            password: "Secure密码🔐Example123!"
        });

        assert.equal(result.success, true);
    });
});
