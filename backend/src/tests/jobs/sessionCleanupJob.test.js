
import {
    describe,
    it
} from "node:test";

import assert from "node:assert/strict";

import {
    getSessionCleanupConfig
} from "../../config/sessionCleanup.js";

import {
    createSessionCleanupJob
} from "../../jobs/sessionCleanupJob.js";


function createConfig(overrides = {}) {

    return {

        ...getSessionCleanupConfig({}),

        runOnStartup: false,

        ...overrides

    };
}


function createLogger() {

    const infoCalls = [];

    const errorCalls = [];

    return {

        infoCalls,

        errorCalls,

        logger: {

            info(...args) {

                infoCalls.push(args);
            },

            error(...args) {

                errorCalls.push(args);
            }

        }

    };
}


function createResult() {

    return {

        skipped: false,

        deletedSessions: 3,

        processedBatches: 1,

        reachedBatchLimit: false

    };
}


function createDeferred() {

    let resolve;

    let reject;

    const promise = new Promise(
        (resolvePromise, rejectPromise) => {

            resolve = resolvePromise;

            reject = rejectPromise;
        }
    );

    return {

        promise,

        resolve,

        reject

    };
}


describe("Session Cleanup Scheduler", () => {

    it("starts in an inactive state", async () => {

        const { logger } = createLogger();

        const job = createSessionCleanupJob({

            config: createConfig(),

            cleanup: async () => createResult(),

            logger

        });

        assert.equal(job.isStarted(), false);

        assert.equal(job.isRunning(), false);

        await job.stop();
    });


    it("does not start when cleanup is disabled", async () => {

        const { logger } = createLogger();

        const job = createSessionCleanupJob({

            config: createConfig({
                enabled: false
            }),

            cleanup: async () => createResult(),

            logger

        });

        assert.equal(job.start(), false);

        assert.equal(job.isStarted(), false);

        await job.stop();
    });


    it("skips manual execution when disabled", async () => {

        const { logger } = createLogger();

        let calls = 0;

        const job = createSessionCleanupJob({

            config: createConfig({
                enabled: false
            }),

            cleanup: async () => {

                calls += 1;

                return createResult();
            },

            logger

        });

        const result = await job.run();

        assert.equal(result.skipped, true);

        assert.equal(calls, 0);

        await job.stop();
    });


    it("starts the scheduler successfully", async () => {

        const { logger } = createLogger();

        const job = createSessionCleanupJob({

            config: createConfig(),

            cleanup: async () => createResult(),

            logger

        });

        try {

            assert.equal(job.start(), true);

            assert.equal(job.isStarted(), true);

        } finally {

            await job.stop();
        }
    });


    it("prevents duplicate scheduler starts", async () => {

        const { logger } = createLogger();

        const job = createSessionCleanupJob({

            config: createConfig(),

            cleanup: async () => createResult(),

            logger

        });

        try {

            assert.equal(job.start(), true);

            assert.equal(job.start(), false);

        } finally {

            await job.stop();
        }
    });


    it("executes cleanup during startup when enabled", async () => {

        const { logger } = createLogger();

        const execution = createDeferred();

        let calls = 0;

        const job = createSessionCleanupJob({

            config: createConfig({
                runOnStartup: true
            }),

            cleanup: async () => {

                calls += 1;

                return execution.promise;
            },

            logger

        });

        try {

            job.start();

            await Promise.resolve();

            assert.equal(calls, 1);

            assert.equal(job.isRunning(), true);

        } finally {

            execution.resolve(createResult());

            await job.stop();
        }
    });


    it("does not execute immediately when startup execution is disabled", async () => {

        const { logger } = createLogger();

        let calls = 0;

        const job = createSessionCleanupJob({

            config: createConfig({

                runOnStartup: false

            }),

            cleanup: async () => {

                calls += 1;

                return createResult();
            },

            logger

        });

        try {

            job.start();

            await Promise.resolve();

            assert.equal(calls, 0);

        } finally {

            await job.stop();
        }
    });


    it("supports manual cleanup execution", async () => {

        const { logger } = createLogger();

        const job = createSessionCleanupJob({

            config: createConfig(),

            cleanup: async () => createResult(),

            logger

        });

        const result = await job.run();

        assert.equal(result.deletedSessions, 3);

        assert.equal(result.processedBatches, 1);

        await job.stop();
    });


    it("passes cleanup configuration to the service", async () => {

        const { logger } = createLogger();

        const config = createConfig({

            batchSize: 250,

            maxBatches: 5

        });

        let receivedConfig;

        const job = createSessionCleanupJob({

            config,

            cleanup: async options => {

                receivedConfig = options.config;

                return createResult();
            },

            logger

        });

        await job.run();

        assert.equal(receivedConfig, config);

        await job.stop();
    });


    it("shares one execution across concurrent calls", async () => {

        const { logger } = createLogger();

        const execution = createDeferred();

        let calls = 0;

        const job = createSessionCleanupJob({

            config: createConfig(),

            cleanup: async () => {

                calls += 1;

                return execution.promise;
            },

            logger

        });

        const first = job.run();

        const second = job.run();

        const third = job.run();

        try {

            assert.equal(first, second);

            assert.equal(second, third);

            await Promise.resolve();

            assert.equal(calls, 1);

        } finally {

            execution.resolve(createResult());

            await Promise.all([
                first,
                second,
                third
            ]);

            await job.stop();
        }
    });


    it("allows another execution after completion", async () => {

        const { logger } = createLogger();

        let calls = 0;

        const job = createSessionCleanupJob({

            config: createConfig(),

            cleanup: async () => {

                calls += 1;

                return createResult();
            },

            logger

        });

        await job.run();

        await job.run();

        assert.equal(calls, 2);

        assert.equal(job.isRunning(), false);

        await job.stop();
    });


    it("handles cleanup failures without rejecting the scheduler execution", async () => {

        const {

            logger,

            errorCalls

        } = createLogger();

        const job = createSessionCleanupJob({

            config: createConfig(),

            cleanup: async () => {

                throw new Error(
                    "Database unavailable"
                );
            },

            logger

        });

        const result = await job.run();

        assert.equal(result.success, false);

        assert.equal(errorCalls.length, 1);

        assert.equal(job.isRunning(), false);

        await job.stop();
    });


    it("recovers after a failed cleanup execution", async () => {

        const { logger } = createLogger();

        let calls = 0;

        const job = createSessionCleanupJob({

            config: createConfig(),

            cleanup: async () => {

                calls += 1;

                if (calls === 1) {

                    throw new Error(
                        "Temporary failure"
                    );
                }

                return createResult();
            },

            logger

        });

        const failed = await job.run();

        const successful = await job.run();

        assert.equal(failed.success, false);

        assert.equal(
            successful.deletedSessions,
            3
        );

        assert.equal(calls, 2);

        await job.stop();
    });


    it("does not log sensitive database error details", async () => {

        const {

            logger,

            errorCalls

        } = createLogger();

        const job = createSessionCleanupJob({

            config: createConfig(),

            cleanup: async () => {

                throw new Error(
                    "Sensitive database details"
                );
            },

            logger

        });

        await job.run();

        const output =
            JSON.stringify(errorCalls);

        assert.doesNotMatch(

            output,

            /Sensitive database details/

        );

        assert.match(

            output,

            /Execution failed/

        );

        await job.stop();
    });


    it("logs cleanup statistics", async () => {

        const {

            logger,

            infoCalls

        } = createLogger();

        const job = createSessionCleanupJob({

            config: createConfig(),

            cleanup: async () => createResult(),

            logger

        });

        await job.run();

        assert.deepEqual(

            infoCalls[0][1],

            {

                deletedSessions: 3,

                processedBatches: 1,

                reachedBatchLimit: false

            }

        );

        await job.stop();
    });


    it("executes periodically using the configured interval", async context => {

        context.mock.timers.enable({

            apis: ["setInterval"]

        });

        const { logger } = createLogger();

        let calls = 0;

        const job = createSessionCleanupJob({

            config: createConfig({

                intervalMs: 60000

            }),

            cleanup: async () => {

                calls += 1;

                return createResult();
            },

            logger

        });

        try {

            job.start();

            context.mock.timers.tick(60000);

            await job.run();

            assert.equal(calls, 1);

            context.mock.timers.tick(60000);

            await job.run();

            assert.equal(calls, 2);

        } finally {

            await job.stop();

            context.mock.timers.reset();
        }
    });


    it("stops future scheduled executions", async context => {

        context.mock.timers.enable({

            apis: ["setInterval"]

        });

        const { logger } = createLogger();

        let calls = 0;

        const job = createSessionCleanupJob({

            config: createConfig({

                intervalMs: 60000

            }),

            cleanup: async () => {

                calls += 1;

                return createResult();
            },

            logger

        });

        try {

            job.start();

            await job.stop();

            context.mock.timers.tick(180000);

            await Promise.resolve();

            assert.equal(calls, 0);

            assert.equal(job.isStarted(), false);

        } finally {

            await job.stop();

            context.mock.timers.reset();
        }
    });


    it("waits for an ongoing cleanup during shutdown", async () => {

        const { logger } = createLogger();

        const execution = createDeferred();

        const job = createSessionCleanupJob({

            config: createConfig(),

            cleanup: async () =>
                execution.promise,

            logger

        });

        const running = job.run();

        let stopped = false;

        const stopping = job.stop().then(() => {

            stopped = true;
        });

        try {

            await Promise.resolve();

            assert.equal(stopped, false);

        } finally {

            execution.resolve(createResult());

            await running;

            await stopping;
        }

        assert.equal(stopped, true);

        assert.equal(job.isRunning(), false);
    });


    it("rejects new executions after shutdown", async () => {

        const { logger } = createLogger();

        let calls = 0;

        const job = createSessionCleanupJob({

            config: createConfig(),

            cleanup: async () => {

                calls += 1;

                return createResult();
            },

            logger

        });

        await job.stop();

        const result = await job.run();

        assert.equal(result.skipped, true);

        assert.equal(calls, 0);
    });


    it("cannot restart a permanently stopped scheduler", async () => {

        const { logger } = createLogger();

        const job = createSessionCleanupJob({

            config: createConfig(),

            cleanup: async () => createResult(),

            logger

        });

        await job.stop();

        assert.equal(job.start(), false);

        assert.equal(job.isStarted(), false);
    });

});
