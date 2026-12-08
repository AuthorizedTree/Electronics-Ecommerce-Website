
export const DEFAULT_SHUTDOWN_TIMEOUT_MS =
    30000;


// Stop accepting connections and wait
// for existing HTTP requests to finish.
export function closeHttpServer(server) {

    return new Promise((resolve, reject) => {

        try {

            server.close(error => {

                if (
                    error &&
                    error.code !== "ERR_SERVER_NOT_RUNNING"
                ) {

                    reject(error);

                    return;
                }

                resolve();
            });

            server.closeIdleConnections?.();

        } catch (error) {

            reject(error);
        }
    });
}


// Create an idempotent graceful shutdown handler.
export function createGracefulShutdown({

    server,

    cleanupJob,

    db,

    logger = console,

    timeoutMs = DEFAULT_SHUTDOWN_TIMEOUT_MS,

    onComplete = exitCode => {

        process.exitCode = exitCode;
    },

    onTimeout = () => {

        process.exit(1);
    }

}) {

    if (
        !Number.isSafeInteger(timeoutMs) ||
        timeoutMs <= 0
    ) {

        throw new Error(
            "Invalid shutdown timeout."
        );
    }

    let shutdownPromise = null;


    function shutdown(signal = "manual") {

        // Prevent duplicate shutdown executions.
        if (shutdownPromise) {

            return shutdownPromise;
        }

        shutdownPromise = Promise.resolve()

            .then(async () => {

                logger.info(
                    `[Shutdown] Received ${signal}.`
                );

                const timeout = setTimeout(() => {

                    logger.error(
                        "[Shutdown] Graceful shutdown timed out."
                    );

                    onTimeout();

                }, timeoutMs);

                let exitCode = 0;

                try {

                    // Stop accepting HTTP requests and
                    // stop the background cleanup scheduler.
                    const results =
                        await Promise.allSettled([

                            closeHttpServer(server),

                            Promise.resolve().then(
                                () => cleanupJob.stop()
                            )

                        ]);

                    if (
                        results.some(
                            result =>
                                result.status === "rejected"
                        )
                    ) {

                        exitCode = 1;

                        logger.error(
                            "[Shutdown] Failed to stop an application component."
                        );
                    }

                    // Disconnect only after both
                    // components have finished stopping.
                    await db.$disconnect();

                } catch {

                    exitCode = 1;

                    logger.error(
                        "[Shutdown] Database disconnection failed."
                    );

                } finally {

                    clearTimeout(timeout);
                }

                logger.info(
                    "[Shutdown] Shutdown completed.",
                    { exitCode }
                );

                onComplete(exitCode);

                return { exitCode };

            });

        return shutdownPromise;
    }


    return {

        shutdown,

        isShuttingDown: () =>
            shutdownPromise !== null

    };
}
