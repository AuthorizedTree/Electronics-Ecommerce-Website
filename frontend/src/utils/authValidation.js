
export const MIN_PASSWORD_LENGTH = 15;

export const MAX_PASSWORD_BYTES = 1024;

export function getPasswordLength(password) {
    return [...password].length;
}

export function getPasswordBytes(password) {
    return new TextEncoder()
        .encode(password).length;
}

// Validate registration form fields
export function validateRegistration(values) {

    const errors = {};

    const firstName = values.firstName.trim();
    const lastName = values.lastName.trim();
    const email = values.email.trim();

    // First name validation
    if (!firstName) {
        errors.firstName =
            "First name is required.";

    } else if (firstName.length > 100) {
        errors.firstName =
            "First name is too long.";
    }

    // Last name validation
    if (!lastName) {
        errors.lastName =
            "Last name is required.";

    } else if (lastName.length > 100) {
        errors.lastName =
            "Last name is too long.";
    }

    // Email validation
    if (!email) {
        errors.email =
            "Email address is required.";

    } else if (
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
        errors.email =
            "Enter a valid email address.";
    }

    // Password validation
    if (
        getPasswordLength(values.password) <
        MIN_PASSWORD_LENGTH
    ) {
        errors.password =
            "Password must contain at least 15 characters.";

    } else if (
        getPasswordBytes(values.password) >
        MAX_PASSWORD_BYTES
    ) {
        errors.password =
            "Password exceeds the maximum allowed size.";
    }

    // Password confirmation
    if (!values.confirmPassword) {
        errors.confirmPassword =
            "Please confirm your password.";

    } else if (
        values.password !== values.confirmPassword
    ) {
        errors.confirmPassword =
            "Passwords do not match.";
    }

    return errors;
}

// Provide password length guidance
export function getPasswordGuidance(password) {

    const length = getPasswordLength(password);

    if (length === 0) {
        return {
            score: 0,
            label: "Enter a password",
            meetsMinimum: false
        };
    }

    if (
        getPasswordBytes(password) >
        MAX_PASSWORD_BYTES
    ) {
        return {
            score: 0,
            label: "Password is too long",
            meetsMinimum: false
        };
    }

    if (length < MIN_PASSWORD_LENGTH) {
        return {
            score: length < 8 ? 1 : 2,
            label: "Too short",
            meetsMinimum: false
        };
    }

    if (length < 20) {
        return {
            score: 3,
            label: "Minimum length met",
            meetsMinimum: true
        };
    }

    return {
        score: 4,
        label: "Longer password",
        meetsMinimum: true
    };
}


export function validateLogin(values) {

    const errors = {};

    const email = values.email.trim();

    // Email validation
    if (!email) {

        errors.email =
            "Email address is required.";

    } else if (
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {

        errors.email =
            "Enter a valid email address.";
    }

    // Password validation
    if (!values.password) {

        errors.password =
            "Password is required.";

    } else if (
        getPasswordBytes(values.password) >
        MAX_PASSWORD_BYTES
    ) {

        errors.password =
            "Password exceeds the maximum allowed size.";
    }

    return errors;
}
