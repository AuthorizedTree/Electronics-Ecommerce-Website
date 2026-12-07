
import {
    describe,
    it,
    expect
} from "vitest";

import {
    parseRetryAfter,
    getRetryAfterSeconds,
    getRemainingSeconds,
    formatRetryCountdown
} from "../../utils/rateLimit.js";


const NOW = Date.parse(
    "2026-12-07T16:00:00Z"
);


describe("Retry-After Parsing", () => {

    it("parses a numeric string", () => {

        expect(
            parseRetryAfter("900", NOW)
        ).toBe(900);
    });

    it("parses a numeric value", () => {

        expect(
            parseRetryAfter(60, NOW)
        ).toBe(60);
    });

    it("removes surrounding whitespace", () => {

        expect(
            parseRetryAfter(" 120 ", NOW)
        ).toBe(120);
    });

    it("accepts a zero waiting period", () => {

        expect(
            parseRetryAfter("0", NOW)
        ).toBe(0);
    });

    it("rejects negative durations", () => {

        expect(
            parseRetryAfter("-10", NOW)
        ).toBeNull();
    });

    it("rejects fractional durations", () => {

        expect(
            parseRetryAfter("1.5", NOW)
        ).toBeNull();
    });

    it("rejects malformed values", () => {

        expect(
            parseRetryAfter("invalid", NOW)
        ).toBeNull();
    });

    it("rejects missing values", () => {

        expect(
            parseRetryAfter(undefined, NOW)
        ).toBeNull();
    });

    it("parses a future HTTP date", () => {

        expect(

            parseRetryAfter(
                "Mon, 07 Dec 2026 16:15:00 GMT",
                NOW
            )

        ).toBe(900);
    });

    it("returns zero for a past HTTP date", () => {

        expect(

            parseRetryAfter(
                "Mon, 07 Dec 2026 15:00:00 GMT",
                NOW
            )

        ).toBe(0);
    });

    it("rejects excessively large durations", () => {

        expect(

            parseRetryAfter(
                "99999999999999999999",
                NOW
            )

        ).toBeNull();
    });

});


describe("Retry-After Response Headers", () => {

    it("reads lowercase response headers", () => {

        expect(

            getRetryAfterSeconds(
                {
                    "retry-after": "900"
                },
                NOW
            )

        ).toBe(900);
    });

    it("reads capitalized response headers", () => {

        expect(

            getRetryAfterSeconds(
                {
                    "Retry-After": "60"
                },
                NOW
            )

        ).toBe(60);
    });

    it("supports Axios-style header getters", () => {

        const headers = {

            get(name) {

                return name === "Retry-After"
                    ? "120"
                    : null;
            }
        };

        expect(

            getRetryAfterSeconds(headers, NOW)

        ).toBe(120);
    });

    it("handles missing response headers", () => {

        expect(

            getRetryAfterSeconds(undefined, NOW)

        ).toBeNull();
    });

});


describe("Remaining Waiting Time", () => {

    it("calculates remaining seconds", () => {

        expect(

            getRemainingSeconds(
                NOW + 900000,
                NOW
            )

        ).toBe(900);
    });

    it("rounds partial seconds upward", () => {

        expect(

            getRemainingSeconds(
                NOW + 1500,
                NOW
            )

        ).toBe(2);
    });

    it("returns zero for expired deadlines", () => {

        expect(

            getRemainingSeconds(
                NOW - 1000,
                NOW
            )

        ).toBe(0);
    });

    it("handles invalid deadlines", () => {

        expect(

            getRemainingSeconds(NaN, NOW)

        ).toBe(0);
    });

});


describe("Countdown Formatting", () => {

    it("formats fifteen minutes", () => {

        expect(
            formatRetryCountdown(900)
        ).toBe("15:00");
    });

    it("pads single-digit seconds", () => {

        expect(
            formatRetryCountdown(65)
        ).toBe("1:05");
    });

    it("formats zero seconds", () => {

        expect(
            formatRetryCountdown(0)
        ).toBe("0:00");
    });

    it("handles hour-long waiting periods", () => {

        expect(
            formatRetryCountdown(3600)
        ).toBe("60:00");
    });

    it("handles invalid durations", () => {

        expect(
            formatRetryCountdown(-5)
        ).toBe("0:00");
    });

});
