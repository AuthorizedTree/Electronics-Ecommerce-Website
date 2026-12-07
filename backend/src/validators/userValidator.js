
import { z } from "zod";

// Validate personal information updates
export const updateProfileSchema = z.object({

    firstName: z.string()
        .trim()
        .min(1, "First name is required.")
        .max(100, "First name is too long."),

    lastName: z.string()
        .trim()
        .min(1, "Last name is required.")
        .max(100, "Last name is too long.")

}).strict();

// Validate password changes
export const changePasswordSchema = z.object({

    currentPassword: z.string()

        .min(1, "Current password is required.")

        .refine(
            password =>
                Buffer.byteLength(password, "utf8") <= 1024,
            "Current password exceeds the maximum allowed size."
        ),

    newPassword: z.string()

        .refine(
            password => [...password].length >= 15,
            "New password must contain at least 15 characters."
        )

        .refine(
            password =>
                Buffer.byteLength(password, "utf8") <= 1024,
            "New password exceeds the maximum allowed size."
        )

}).strict().refine(

    values =>
        values.currentPassword !== values.newPassword,

    {
        message:
            "New password must differ from the current password.",

        path: ["newPassword"]
    }
);

// Validate session identifiers
export const sessionIdSchema = z.string().uuid();
