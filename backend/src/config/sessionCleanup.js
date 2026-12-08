
const MINUTE_MS = 60 * 1000;

const DAY_MS = 24 * 60 * MINUTE_MS;


export const SESSION_CLEANUP_DEFAULTS =
    Object.freeze({

        enabled: true,

        intervalMinutes: 60,

        retentionDays: 7,

        batchSize: 500,

        maxBatches: 10,

        runOnStartup: true

    });


// Read a validated boolean environment variable.
function readBoolean(value, fallback, name) {

    if (value === undefined) {

        return fallback;
    }

    if (value === "true") {

        return true;
    }

    if (value === "false") {

        return false;
    }

    throw new Error(
        `${name} must be true or false.`
    );
}


// Read a validated integer environment variable.
function readInteger(
    value,
    fallback,
    minimum,
    maximum,
    name
) {

    if (value === undefined) {

        return fallback;
    }

    if (
        typeof value !== "string" ||
        !/^\d+$/.test(value)
    ) {

        throw new Error(
            `${name} must be an integer.`
        );
    }

    const number = Number(value);

    if (
        !Number.isSafeInteger(number) ||
        number < minimum ||
        number > maximum
    ) {

        throw new Error(
            `${name} must be between ${minimum} and ${maximum}.`
        );
    }

    return number;
}


// Retrieve and validate session cleanup configuration.
export function getSessionCleanupConfig(
    env = process.env
) {

    const defaults =
        SESSION_CLEANUP_DEFAULTS;


    const enabled = readBoolean(

        env.SESSION_CLEANUP_ENABLED,

        defaults.enabled,

        "SESSION_CLEANUP_ENABLED"

    );


    const intervalMinutes = readInteger(

        env.SESSION_CLEANUP_INTERVAL_MINUTES,

        defaults.intervalMinutes,

        1,

        1440,

        "SESSION_CLEANUP_INTERVAL_MINUTES"

    );


    const retentionDays = readInteger(

        env.SESSION_CLEANUP_RETENTION_DAYS,

        defaults.retentionDays,

        1,

        365,

        "SESSION_CLEANUP_RETENTION_DAYS"

    );


    const batchSize = readInteger(

        env.SESSION_CLEANUP_BATCH_SIZE,

        defaults.batchSize,

        1,

        1000,

        "SESSION_CLEANUP_BATCH_SIZE"

    );


    const maxBatches = readInteger(

        env.SESSION_CLEANUP_MAX_BATCHES,

        defaults.maxBatches,

        1,

        100,

        "SESSION_CLEANUP_MAX_BATCHES"

    );


    const runOnStartup = readBoolean(

        env.SESSION_CLEANUP_RUN_ON_STARTUP,

        defaults.runOnStartup,

        "SESSION_CLEANUP_RUN_ON_STARTUP"

    );


    return Object.freeze({

        enabled,

        intervalMinutes,

        intervalMs:
            intervalMinutes * MINUTE_MS,

        retentionDays,

        retentionMs:
            retentionDays * DAY_MS,

        batchSize,

        maxBatches,

        runOnStartup

    });
}
