
const ALLOWED_REDIRECT_PATHS = new Set([
    "/",
    "/account",
    "/seller/dashboard",
    "/admin/dashboard"
]);

// Determine a safe post-login destination
export function getSafeRedirectPath(from) {

    if (
        !from ||
        typeof from !== "object"
    ) {
        return "/";
    }

    const {
        pathname,
        search = "",
        hash = ""
    } = from;

    // Only permit recognized internal routes
    if (
        typeof pathname !== "string" ||
        !ALLOWED_REDIRECT_PATHS.has(pathname)
    ) {
        return "/";
    }

    // Validate optional query parameters
    if (
        typeof search !== "string" ||
        (
            search !== "" &&
            !search.startsWith("?")
        ) ||
        search.includes("#")
    ) {
        return "/";
    }

    // Validate optional URL fragments
    if (
        typeof hash !== "string" ||
        (
            hash !== "" &&
            !hash.startsWith("#")
        )
    ) {
        return "/";
    }

    // Reject control characters
    if (
        [...(search + hash)].some(character =>
            character.charCodeAt(0) < 32 ||
            character.charCodeAt(0) === 127
        )
    ) {
        return "/";
    }

    return {
        pathname,
        search,
        hash
    };
}
