
import {
    describe,
    it
} from "node:test";

import assert from "node:assert/strict";

import {
    getRemainingSessionLifetime,
    getSessionCredentialLifetimes
} from "../../utils/sessionExpiration.js";

const MINUTE = 60 * 1000;

const HOUR = 60 * MINUTE;

const DAY = 24 * HOUR;

const NOW = Date.UTC(
    2026, 11, 6, 12, 0, 0
);

const config = {

    accessTokenMaxAge: 15 * MINUTE,

    refreshTokenMaxAge: 7 * DAY

};

describe("Session Expiration Utility", () => {

    it("calculates the remaining session lifetime", () => {

        const expiresAt =
            new Date(NOW + DAY);

        assert.equal(

            getRemainingSessionLifetime(
                expiresAt,
                NOW
            ),

            DAY

        );
    });

    it("returns zero for expired sessions", () => {

        assert.equal(

            getRemainingSessionLifetime(
                new Date(NOW - MINUTE),
                NOW
            ),

            0

        );
    });

    it("returns zero at the expiration boundary", () => {

        assert.equal(

            getRemainingSessionLifetime(
                new Date(NOW),
                NOW
            ),

            0

        );
    });

    it("rejects invalid expiration dates", () => {

        assert.throws(

            () => getRemainingSessionLifetime(
                new Date("invalid-date"),
                NOW
            ),

            TypeError

        );
    });

    it("rejects non-Date expiration values", () => {

        assert.throws(

            () => getRemainingSessionLifetime(
                "invalid-date",
                NOW
            ),

            TypeError

        );
    });

    it("rejects invalid current timestamps", () => {

        assert.throws(

            () => getRemainingSessionLifetime(
                new Date(NOW + DAY),
                NaN
            ),

            TypeError

        );
    });

});

describe("Authentication Credential Lifetimes", () => {

    it("preserves configured lifetimes for new sessions", () => {

        const result =
            getSessionCredentialLifetimes(
                new Date(NOW + 7 * DAY),
                config,
                NOW
            );

        assert.equal(
            result.accessMaxAge,
            15 * MINUTE
        );

        assert.equal(
            result.refreshMaxAge,
            7 * DAY
        );

        assert.equal(
            result.accessExpiresInSeconds,
            900
        );
    });

    it("limits refresh cookies to the remaining session", () => {

        const result =
            getSessionCredentialLifetimes(
                new Date(NOW + DAY),
                config,
                NOW
            );

        assert.equal(
            result.refreshMaxAge,
            DAY
        );
    });

    it("limits access credentials near session expiration", () => {

        const result =
            getSessionCredentialLifetimes(
                new Date(NOW + 5 * MINUTE),
                config,
                NOW
            );

        assert.equal(
            result.accessMaxAge,
            5 * MINUTE
        );

        assert.equal(
            result.accessExpiresInSeconds,
            300
        );
    });

    it("does not extend configured access lifetimes", () => {

        const result =
            getSessionCredentialLifetimes(
                new Date(NOW + 2 * DAY),
                config,
                NOW
            );

        assert.equal(
            result.accessMaxAge,
            15 * MINUTE
        );
    });

    it("does not extend configured refresh lifetimes", () => {

        const result =
            getSessionCredentialLifetimes(
                new Date(NOW + 10 * DAY),
                config,
                NOW
            );

        assert.equal(
            result.refreshMaxAge,
            7 * DAY
        );
    });

    it("returns zero lifetimes for expired sessions", () => {

        const result =
            getSessionCredentialLifetimes(
                new Date(NOW - HOUR),
                config,
                NOW
            );

        assert.deepEqual(result, {

            remainingLifetime: 0,

            accessMaxAge: 0,

            refreshMaxAge: 0,

            accessExpiresInSeconds: 0

        });
    });

    it("rounds JWT expiration down to whole seconds", () => {

        const result =
            getSessionCredentialLifetimes(
                new Date(NOW + 1500),
                config,
                NOW
            );

        assert.equal(
            result.accessMaxAge,
            1500
        );

        assert.equal(
            result.accessExpiresInSeconds,
            1
        );
    });

    it("detects sessions with less than one second remaining", () => {

        const result =
            getSessionCredentialLifetimes(
                new Date(NOW + 500),
                config,
                NOW
            );

        assert.equal(
            result.accessExpiresInSeconds,
            0
        );
    });

    it("rejects invalid access token configurations", () => {

        assert.throws(

            () => getSessionCredentialLifetimes(

                new Date(NOW + DAY),

                {
                    ...config,
                    accessTokenMaxAge: -1
                },

                NOW

            ),

            TypeError

        );
    });

    it("rejects invalid refresh token configurations", () => {

        assert.throws(

            () => getSessionCredentialLifetimes(

                new Date(NOW + DAY),

                {
                    ...config,
                    refreshTokenMaxAge: undefined
                },

                NOW

            ),

            TypeError

        );
    });

});
