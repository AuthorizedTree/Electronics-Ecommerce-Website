
import {
    describe,
    it
} from "node:test";

import assert from "node:assert/strict";

import {
    updateProfileSchema,
    changePasswordSchema,
    sessionIdSchema
} from "../../validators/userValidator.js";

const validProfile = {

    firstName: "Test",
    lastName: "Customer"

};

const validPasswordChange = {

    currentPassword: "ExamplePassword123!",

    newPassword: "NewExamplePassword456!"

};

describe("Profile Validation", () => {

    it("accepts valid profile information", () => {

        assert.equal(
            updateProfileSchema
                .safeParse(validProfile).success,
            true
        );
    });

    it("trims surrounding name whitespace", () => {

        const result = updateProfileSchema.parse({

            firstName: " Test ",

            lastName: " Customer "

        });

        assert.deepEqual(result, validProfile);
    });

    it("rejects empty first names", () => {

        assert.equal(
            updateProfileSchema.safeParse({

                ...validProfile,

                firstName: ""

            }).success,

            false
        );
    });

    it("rejects empty last names", () => {

        assert.equal(
            updateProfileSchema.safeParse({

                ...validProfile,

                lastName: "   "

            }).success,

            false
        );
    });

    it("rejects oversized names", () => {

        assert.equal(
            updateProfileSchema.safeParse({

                ...validProfile,

                firstName: "a".repeat(101)

            }).success,

            false
        );
    });

    it("rejects role modification attempts", () => {

        assert.equal(
            updateProfileSchema.safeParse({

                ...validProfile,

                role: "ADMIN"

            }).success,

            false
        );
    });

    it("rejects email modification attempts", () => {

        assert.equal(
            updateProfileSchema.safeParse({

                ...validProfile,

                email: "another@example.com"

            }).success,

            false
        );
    });

    it("rejects account status modification", () => {

        assert.equal(
            updateProfileSchema.safeParse({

                ...validProfile,

                isActive: false

            }).success,

            false
        );
    });

});

describe("Password Change Validation", () => {

    it("accepts valid password changes", () => {

        assert.equal(
            changePasswordSchema
                .safeParse(validPasswordChange).success,
            true
        );
    });

    it("requires the current password", () => {

        assert.equal(
            changePasswordSchema.safeParse({

                ...validPasswordChange,

                currentPassword: ""

            }).success,

            false
        );
    });

    it("rejects short new passwords", () => {

        assert.equal(
            changePasswordSchema.safeParse({

                ...validPasswordChange,

                newPassword: "short"

            }).success,

            false
        );
    });

    it("rejects unchanged passwords", () => {

        assert.equal(
            changePasswordSchema.safeParse({

                currentPassword: "ExamplePassword123!",

                newPassword: "ExamplePassword123!"

            }).success,

            false
        );
    });

    it("rejects oversized new passwords", () => {

        assert.equal(
            changePasswordSchema.safeParse({

                ...validPasswordChange,

                newPassword: "a".repeat(1025)

            }).success,

            false
        );
    });

    it("preserves password whitespace", () => {

        const values = {

            currentPassword: " OldPassword123! ",

            newPassword: " NewPassword456! "

        };

        assert.deepEqual(
            changePasswordSchema.parse(values),
            values
        );
    });

    it("accepts Unicode passwords", () => {

        assert.equal(
            changePasswordSchema.safeParse({

                ...validPasswordChange,

                newPassword: "安全密码🔐ExamplePassword"

            }).success,

            true
        );
    });

});

describe("Session Identifier Validation", () => {

    it("accepts valid UUIDs", () => {

        assert.equal(
            sessionIdSchema.safeParse(
                "10000000-0000-4000-8000-000000000001"
            ).success,

            true
        );
    });

    it("rejects invalid UUIDs", () => {

        assert.equal(
            sessionIdSchema
                .safeParse("invalid-session").success,

            false
        );
    });

});
