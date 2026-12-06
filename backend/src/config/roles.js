
export const ROLES = Object.freeze({
    CUSTOMER: "CUSTOMER",
    SELLER: "SELLER",
    ADMIN: "ADMIN"
});

export const VALID_ROLES = Object.freeze(
    Object.values(ROLES)
);

export function isValidRole(role) {
    return VALID_ROLES.includes(role);
}
