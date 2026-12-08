
import {
    describe,
    it
} from "node:test";

import assert from "node:assert/strict";

import {
    getSessionCleanupConfig,
    SESSION_CLEANUP_DEFAULTS
} from "../../config/sessionCleanup.js";


describe("Session Cleanup Configuration", () => {

    it("uses the default configuration", () => {

        const config =
            getSessionCleanupConfig({});

        assert.equal(config.enabled, true);

        assert.equal(config.intervalMinutes, 60);

        assert.equal(config.retentionDays, 7);

        assert.equal(config.batchSize, 500);

        assert.equal(config.maxBatches, 10);

        assert.equal(config.runOnStartup, true);
    });


    it("converts minutes to milliseconds", () => {

        const config =
            getSessionCleanupConfig({});

        assert.equal(

            config.intervalMs,

            3600000

        );
    });


    it("converts retention days to milliseconds", () => {

        const config =
            getSessionCleanupConfig({});

        assert.equal(

            config.retentionMs,

            604800000

        );
    });


    it("supports disabling cleanup", () => {

        const config =
            getSessionCleanupConfig({

                SESSION_CLEANUP_ENABLED: "false"

            });

        assert.equal(config.enabled, false);
    });


    it("supports disabling startup execution", () => {

        const config =
            getSessionCleanupConfig({

                SESSION_CLEANUP_RUN_ON_STARTUP:
                    "false"

            });

        assert.equal(

            config.runOnStartup,

            false

        );
    });


    it("supports custom valid configuration", () => {

        const config =
            getSessionCleanupConfig({

                SESSION_CLEANUP_INTERVAL_MINUTES:
                    "30",

                SESSION_CLEANUP_RETENTION_DAYS:
                    "14",

                SESSION_CLEANUP_BATCH_SIZE:
                    "250",

                SESSION_CLEANUP_MAX_BATCHES:
                    "5"

            });

        assert.equal(config.intervalMinutes, 30);

        assert.equal(config.retentionDays, 14);

        assert.equal(config.batchSize, 250);

        assert.equal(config.maxBatches, 5);
    });


    it("rejects invalid enabled values", () => {

        assert.throws(() => {

            getSessionCleanupConfig({

                SESSION_CLEANUP_ENABLED: "yes"

            });

        }, /SESSION_CLEANUP_ENABLED/);
    });


    it("rejects invalid startup values", () => {

        assert.throws(() => {

            getSessionCleanupConfig({

                SESSION_CLEANUP_RUN_ON_STARTUP:
                    "invalid"

            });

        }, /SESSION_CLEANUP_RUN_ON_STARTUP/);
    });


    it("rejects zero cleanup intervals", () => {

        assert.throws(() => {

            getSessionCleanupConfig({

                SESSION_CLEANUP_INTERVAL_MINUTES:
                    "0"

            });

        }, /SESSION_CLEANUP_INTERVAL_MINUTES/);
    });


    it("rejects excessive cleanup intervals", () => {

        assert.throws(() => {

            getSessionCleanupConfig({

                SESSION_CLEANUP_INTERVAL_MINUTES:
                    "1441"

            });

        }, /SESSION_CLEANUP_INTERVAL_MINUTES/);
    });


    it("rejects zero retention periods", () => {

        assert.throws(() => {

            getSessionCleanupConfig({

                SESSION_CLEANUP_RETENTION_DAYS:
                    "0"

            });

        }, /SESSION_CLEANUP_RETENTION_DAYS/);
    });


    it("rejects negative retention periods", () => {

        assert.throws(() => {

            getSessionCleanupConfig({

                SESSION_CLEANUP_RETENTION_DAYS:
                    "-7"

            });

        }, /SESSION_CLEANUP_RETENTION_DAYS/);
    });


    it("rejects fractional batch sizes", () => {

        assert.throws(() => {

            getSessionCleanupConfig({

                SESSION_CLEANUP_BATCH_SIZE:
                    "10.5"

            });

        }, /SESSION_CLEANUP_BATCH_SIZE/);
    });


    it("rejects excessive batch sizes", () => {

        assert.throws(() => {

            getSessionCleanupConfig({

                SESSION_CLEANUP_BATCH_SIZE:
                    "1001"

            });

        }, /SESSION_CLEANUP_BATCH_SIZE/);
    });


    it("rejects invalid maximum batch counts", () => {

        assert.throws(() => {

            getSessionCleanupConfig({

                SESSION_CLEANUP_MAX_BATCHES:
                    "0"

            });

        }, /SESSION_CLEANUP_MAX_BATCHES/);
    });


    it("rejects empty configuration values", () => {

        assert.throws(() => {

            getSessionCleanupConfig({

                SESSION_CLEANUP_BATCH_SIZE:
                    ""

            });

        }, /SESSION_CLEANUP_BATCH_SIZE/);
    });


    it("returns immutable configuration", () => {

        assert.equal(

            Object.isFrozen(
                getSessionCleanupConfig({})
            ),

            true

        );
    });


    it("preserves immutable defaults", () => {

        assert.equal(

            Object.isFrozen(
                SESSION_CLEANUP_DEFAULTS
            ),

            true

        );
    });

});
