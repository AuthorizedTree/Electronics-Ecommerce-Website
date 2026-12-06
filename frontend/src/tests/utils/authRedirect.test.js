
import {
    describe,
    it,
    expect
} from "vitest";

import {
    getSafeRedirectPath
} from "../../utils/authRedirect.js";

describe("Authentication Redirect Safety", () => {

    it("defaults to the homepage without a destination", () => {

        expect(
            getSafeRedirectPath(undefined)
        ).toBe("/");
    });

    it("handles null destinations", () => {

        expect(
            getSafeRedirectPath(null)
        ).toBe("/");
    });

    it("accepts the account page", () => {

        expect(
            getSafeRedirectPath({
                pathname: "/account"
            })
        ).toEqual({
            pathname: "/account",
            search: "",
            hash: ""
        });
    });

    it("accepts the seller dashboard", () => {

        expect(
            getSafeRedirectPath({
                pathname: "/seller/dashboard"
            }).pathname
        ).toBe("/seller/dashboard");
    });

    it("accepts the administrator dashboard", () => {

        expect(
            getSafeRedirectPath({
                pathname: "/admin/dashboard"
            }).pathname
        ).toBe("/admin/dashboard");
    });

    it("preserves query parameters and URL fragments", () => {

        const destination = {
            pathname: "/account",
            search: "?tab=settings",
            hash: "#security"
        };

        expect(
            getSafeRedirectPath(destination)
        ).toEqual(destination);
    });

    it("rejects external websites", () => {

        expect(
            getSafeRedirectPath({
                pathname: "https://external.example"
            })
        ).toBe("/");
    });

    it("rejects protocol-relative URLs", () => {

        expect(
            getSafeRedirectPath({
                pathname: "//external.example"
            })
        ).toBe("/");
    });

    it("rejects unknown internal routes", () => {

        expect(
            getSafeRedirectPath({
                pathname: "/unknown"
            })
        ).toBe("/");
    });

    it("rejects redirects back to the login page", () => {

        expect(
            getSafeRedirectPath({
                pathname: "/login"
            })
        ).toBe("/");
    });

    it("rejects backslashes in redirect paths", () => {

        expect(
            getSafeRedirectPath({
                pathname: "/\\external.example"
            })
        ).toBe("/");
    });

    it("rejects malformed query parameters", () => {

        expect(
            getSafeRedirectPath({
                pathname: "/account",
                search: "invalid-query"
            })
        ).toBe("/");
    });

    it("rejects malformed URL fragments", () => {

        expect(
            getSafeRedirectPath({
                pathname: "/account",
                hash: "invalid-fragment"
            })
        ).toBe("/");
    });

    it("rejects non-string pathnames", () => {

        expect(
            getSafeRedirectPath({
                pathname: 123
            })
        ).toBe("/");
    });

    it("rejects control characters", () => {

        expect(
            getSafeRedirectPath({
                pathname: "/account",
                search: "?tab=\nsettings"
            })
        ).toBe("/");
    });
});
