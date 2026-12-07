
// Parse a Retry-After header into seconds
export function parseRetryAfter(
    value,
    now = Date.now()
) {

    if (
        typeof value !== "string" &&
        typeof value !== "number"
    ) {
        return null;
    }

    if (!Number.isFinite(now)) {
        return null;
    }

    const normalized =
        String(value).trim();

    if (!normalized) {
        return null;
    }

    // Retry-After expressed as seconds
    if (/^\d+$/.test(normalized)) {

        const seconds =
            Number(normalized);

        if (
            !Number.isSafeInteger(seconds) ||
            !Number.isSafeInteger(now + seconds * 1000)
        ) {
            return null;
        }

        return seconds;
    }

    // Retry-After expressed as an HTTP date
    const httpDatePattern =
        /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/;

    if (!httpDatePattern.test(normalized)) {

        return null;
    }

    const retryDate =
        Date.parse(normalized);

    if (!Number.isFinite(retryDate)) {

        return null;
    }

    return Math.max(

        0,

        Math.ceil(
            (retryDate - now) / 1000
        )

    );
}


// Retrieve Retry-After from Axios response headers
export function getRetryAfterSeconds(
    headers,
    now = Date.now()
) {

    if (!headers) {

        return null;
    }

    const value =
        typeof headers.get === "function"

            ? headers.get("Retry-After")

            : headers["retry-after"] ??
              headers["Retry-After"];

    return parseRetryAfter(
        value,
        now
    );
}


// Calculate the remaining countdown duration
export function getRemainingSeconds(
    deadline,
    now = Date.now()
) {

    if (
        !Number.isFinite(deadline) ||
        !Number.isFinite(now)
    ) {
        return 0;
    }

    return Math.max(

        0,

        Math.ceil(
            (deadline - now) / 1000
        )

    );
}


// Format a countdown as minutes and seconds
export function formatRetryCountdown(seconds) {

    if (
        !Number.isFinite(seconds) ||
        seconds < 0
    ) {
        return "0:00";
    }

    const totalSeconds =
        Math.ceil(seconds);

    const minutes =
        Math.floor(totalSeconds / 60);

    const remaining =
        totalSeconds % 60;

    return `${minutes}:${String(remaining).padStart(2, "0")}`;
}
