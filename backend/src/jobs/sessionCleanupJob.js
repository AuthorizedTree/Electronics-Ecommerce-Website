
import {
    getSessionCleanupConfig
} from "../config/sessionCleanup.js";

import {
    cleanupExpiredSessions
} from "../services/sessionCleanupService.js";


// Create a managed session cleanup background job.
export function createSessionCleanupJob({

    config = getSessionCleanupConfig(),

    cleanup = cleanupExpiredSessions,

    logger = console

} = {}) {

    let timer = null;

    let runningPromise = null;

    let started = false;

    let stopping = false;


    // Execute one cleanup operation.
    function run() {

        if (
            !config.enabled ||
            stopping
        ) {

            return Promise.resolve({

                skipped: true

            });
        }


        // Share an existing execution instead of
        // starting another overlapping operation.
        if (runningPromise) {

            return runningPromise;
        }


        runningPromise = Promise.resolve()

            .then(() => {

                return cleanup({

                    config

                });

            })

            .then(result => {

                logger.info(

                    "[Session Cleanup] Completed.",

                    {

                        deletedSessions:
                            result.deletedSessions,

                        processedBatches:
                            result.processedBatches,

                        reachedBatchLimit:
                            result.reachedBatchLimit

                    }

                );

                return result;

            })

            .catch(() => {

                // Do not log database credentials,
                // token hashes or sensitive query details.
                logger.error(

                    "[Session Cleanup] Execution failed."

                );

                return {

                    success: false

                };

            })

            .finally(() => {

                runningPromise = null;

            });

        return runningPromise;
    }


    // Start the scheduler.
    function start() {

        if (
            !config.enabled ||
            started ||
            stopping
        ) {

            return false;
        }

        started = true;


        timer = setInterval(() => {

            void run();

        }, config.intervalMs);


        // The timer should not prevent Node.js
        // from exiting when other work has finished.
        timer.unref?.();


        logger.info(

            "[Session Cleanup] Scheduler started."

        );


        if (config.runOnStartup) {

            void run();
        }

        return true;
    }


    // Stop future runs and wait for ongoing cleanup.
    async function stop() {

        stopping = true;

        started = false;


        if (timer !== null) {

            clearInterval(timer);

            timer = null;
        }


        if (runningPromise) {

            await runningPromise;
        }
    }


    return {

        start,

        stop,

        run,

        isRunning: () =>
            runningPromise !== null,

        isStarted: () =>
            started

    };
}
