
import { z } from "zod";

export const registerSchema = z.strictObject({

    firstName: z.string()
        .trim()
        .min(1, "First name is required.")
        .max(100, "First name is too long."),

    lastName: z.string()
        .trim()
        .min(1, "Last name is required.")
        .max(100, "Last name is too long."),

    email: z.string()
        .trim()
        .toLowerCase()
        .max(254, "Email address is too long.")
        .pipe(
            z.email("Invalid email address.")
        ),

    password: z.string()
        .refine(
            (password) =>
                [...password].length >= 15,
            {
                message:
                    "Password must contain at least 15 characters."
            }
        )
        .refine(
            (password) =>
                Buffer.byteLength(password, "utf8") <= 1024,
            {
                message:
                    "Password exceeds the maximum allowed size."
            }
        )
});

export const loginSchema = z.strictObject({

    email: z.string()
        .trim()
        .toLowerCase()
        .max(254, "Email address is too long.")
        .pipe(
            z.email("Invalid email address.")
        ),

    password: z.string()
        .min(1, "Password is required.")
        .refine(
            (password) =>
                Buffer.byteLength(password, "utf8") <= 1024,
            {
                message:
                    "Password exceeds the maximum allowed size."
            }
        )
});
