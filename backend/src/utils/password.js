
import argon2 from "argon2";

// Argon2id security configuration
const HASH_OPTIONS = Object.freeze({
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
    hashLength: 32
});

// Validate password input before hashing
function validatePasswordInput(password) {
    if (typeof password !== "string") {
        throw new TypeError(
            "Password must be a string."
        );
    }

    if (password.length === 0) {
        throw new Error(
            "Password cannot be empty."
        );
    }

    if (Buffer.byteLength(password, "utf8") > 1024) {
        throw new Error(
            "Password exceeds the maximum allowed size."
        );
    }
}

// Generate a secure password hash
export async function hashPassword(password) {
    validatePasswordInput(password);

    return await argon2.hash(
        password,
        HASH_OPTIONS
    );
}

// Verify a password against its stored hash
export async function verifyPassword(
    password,
    passwordHash
) {
    validatePasswordInput(password);

    if (
        typeof passwordHash !== "string" ||
        !passwordHash.startsWith("$argon2id$")
    ) {
        return false;
    }

    return await argon2.verify(
        passwordHash,
        password
    );
}

// Determine whether a stored hash needs updating
export function needsPasswordRehash(passwordHash) {
    if (
        typeof passwordHash !== "string" ||
        !passwordHash.startsWith("$argon2id$")
    ) {
        return true;
    }

    return argon2.needsRehash(
        passwordHash,
        HASH_OPTIONS
    );
}
