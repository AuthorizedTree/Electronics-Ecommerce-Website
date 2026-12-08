
import {
    describe,
    it
} from "node:test";

import assert from "node:assert/strict";

import {
    closeHttpServer,
    createGracefulShutdown,
    DEFAULT_SHUTDOWN_TIMEOUT_MS
} from "../../utils/gracefulShutdown.js";


function createDeferred() {

    let resolve;

    const promise = new Promise(
        resolvePromise => {

            resolve = resolvePromise;
        }
    );

    return { promise, resolve };
}


function createDependencies() {

    const calls = [];

    const completedExitCodes = [];

    const errors = [];

    const server = {

        close(callback) {

            calls.push("server.close");

            callback();
        },

        closeIdleConnections() {

            calls.push(
                "server.closeIdleConnections"
            );
        }
    };


    const cleanupJob = {

        async stop() {

            calls.push("cleanup.stop");
        }
    };


    const db = {

        async $disconnect() {

            calls.push("database.disconnect");
        }
    };


    const logger = {

        info() {},

        error(...args) {

            errors.push(args);
        }
    };


    return {

        calls,

        errors,

        completedExitCodes,

        server,

        cleanupJob,

        db,

        logger,

        onComplete(exitCode) {

            completedExitCodes.push(exitCode);
        },

        onTimeout() {

            calls.push("shutdown.timeout");
        }
    };
}


describe("HTTP Server Shutdown", () => {

    it("closes the HTTP server", async () => {

        const deps = createDependencies();

        await closeHttpServer(deps.server);

        assert.ok(
            deps.calls.includes("server.close")
        );
    });


    it("closes idle connections", async () => {

        const deps = createDependencies();

        await closeHttpServer(deps.server);

        assert.ok(

            deps.calls.includes(
                "server.closeIdleConnections"
            )

        );
    });


    it("handles an already stopped server", async () => {

        const server = {

            close(callback) {

                const error =
                    new Error("Server is not running.");

                error.code =
                    "ERR_SERVER_NOT_RUNNING";

                callback(error);
            }
        };

        await closeHttpServer(server);
    });


    it("propagates unexpected close errors", async () => {

        const server = {

            close(callback) {

                callback(
                    new Error("Unexpected close error.")
                );
            }
        };

        await assert.rejects(

            closeHttpServer(server),

            /Unexpected close error/

        );
    });


    it("handles synchronous close errors", async () => {

        const server = {

            close() {

                throw new Error(
                    "Synchronous close error."
                );
            }
        };

        await assert.rejects(

            closeHttpServer(server),

            /Synchronous close error/

        );
    });

});


describe("Graceful Application Shutdown", () => {

    it("uses a thirty-second default timeout", () => {

        assert.equal(

            DEFAULT_SHUTDOWN_TIMEOUT_MS,

            30000

        );
    });


    it("rejects invalid shutdown timeouts", () => {

        const deps = createDependencies();

        assert.throws(() => {

            createGracefulShutdown({

                ...deps,

                timeoutMs: 0

            });

        }, /Invalid shutdown timeout/);
    });


    it("starts in a non-shutdown state", () => {

        const deps = createDependencies();

        const handler =
            createGracefulShutdown(deps);

        assert.equal(

            handler.isShuttingDown(),

            false

        );
    });


    it("marks shutdown as started", async () => {

        const deps = createDependencies();

        const handler =
            createGracefulShutdown(deps);

        const execution =
            handler.shutdown("SIGINT");

        assert.equal(

            handler.isShuttingDown(),

            true

        );

        await execution;
    });


    it("successfully closes the application", async () => {

        const deps = createDependencies();

        const handler =
            createGracefulShutdown(deps);

        const result =
            await handler.shutdown("SIGINT");

        assert.equal(result.exitCode, 0);

        assert.deepEqual(

            deps.completedExitCodes,

            [0]

        );

        assert.ok(
            deps.calls.includes("server.close")
        );

        assert.ok(
            deps.calls.includes("cleanup.stop")
        );

        assert.ok(
            deps.calls.includes("database.disconnect")
        );
    });


    it("disconnects the database after stopping other components", async () => {

        const deps = createDependencies();

        const handler =
            createGracefulShutdown(deps);

        await handler.shutdown("SIGTERM");

        const databaseIndex =
            deps.calls.indexOf(
                "database.disconnect"
            );

        const serverIndex =
            deps.calls.indexOf(
                "server.close"
            );

        const cleanupIndex =
            deps.calls.indexOf(
                "cleanup.stop"
            );

        assert.ok(databaseIndex > serverIndex);

        assert.ok(databaseIndex > cleanupIndex);
    });


    it("prevents duplicate shutdown operations", async () => {

        const deps = createDependencies();

        const handler =
            createGracefulShutdown(deps);

        const first =
            handler.shutdown("SIGINT");

        const second =
            handler.shutdown("SIGTERM");

        assert.equal(first, second);

        await Promise.all([first, second]);

        assert.equal(

            deps.calls.filter(
                call => call === "server.close"
            ).length,

            1

        );

        assert.equal(

            deps.calls.filter(
                call => call === "database.disconnect"
            ).length,

            1

        );
    });


    it("waits for ongoing background cleanup", async () => {

        const deps = createDependencies();

        const cleanup = createDeferred();

        const cleanupStarted = createDeferred();

        deps.cleanupJob.stop = async () => {

            cleanupStarted.resolve();

            await cleanup.promise;
        };

        const handler =
            createGracefulShutdown(deps);

        const execution =
            handler.shutdown();

        try {

            await cleanupStarted.promise;

            assert.equal(

                deps.calls.includes(
                    "database.disconnect"
                ),

                false

            );

        } finally {

            cleanup.resolve();

            await execution;
        }

        assert.ok(

            deps.calls.includes(
                "database.disconnect"
            )

        );
    });


    it("waits for active HTTP requests", async () => {

        const deps = createDependencies();

        const closingStarted = createDeferred();

        let closeCallback;

        deps.server.close = callback => {

            closeCallback = callback;

            closingStarted.resolve();
        };

        const handler =
            createGracefulShutdown(deps);

        const execution =
            handler.shutdown();

        try {

            await closingStarted.promise;

            assert.equal(

                deps.calls.includes(
                    "database.disconnect"
                ),

                false

            );

        } finally {

            closeCallback();

            await execution;
        }

        assert.ok(

            deps.calls.includes(
                "database.disconnect"
            )

        );
    });


    it("reports HTTP shutdown failures", async () => {

        const deps = createDependencies();

        deps.server.close = callback => {

            callback(
                new Error("HTTP shutdown failed.")
            );
        };

        const handler =
            createGracefulShutdown(deps);

        const result =
            await handler.shutdown();

        assert.equal(result.exitCode, 1);

        assert.ok(

            deps.calls.includes(
                "database.disconnect"
            )

        );
    });


    it("reports cleanup shutdown failures", async () => {

        const deps = createDependencies();

        deps.cleanupJob.stop = async () => {

            throw new Error(
                "Cleanup shutdown failed."
            );
        };

        const handler =
            createGracefulShutdown(deps);

        const result =
            await handler.shutdown();

        assert.equal(result.exitCode, 1);

        assert.ok(

            deps.calls.includes(
                "database.disconnect"
            )

        );
    });


    it("reports database disconnection failures", async () => {

        const deps = createDependencies();

        deps.db.$disconnect = async () => {

            throw new Error(
                "Database disconnection failed."
            );
        };

        const handler =
            createGracefulShutdown(deps);

        const result =
            await handler.shutdown();

        assert.equal(result.exitCode, 1);

        assert.deepEqual(

            deps.completedExitCodes,

            [1]

        );
    });


    it("does not expose sensitive shutdown errors", async () => {

        const deps = createDependencies();

        deps.db.$disconnect = async () => {

            throw new Error(
                "Sensitive database credentials"
            );
        };

        const handler =
            createGracefulShutdown(deps);

        await handler.shutdown();

        assert.doesNotMatch(

            JSON.stringify(deps.errors),

            /Sensitive database credentials/

        );
    });


    it("invokes the timeout handler when shutdown stalls", async context => {

        context.mock.timers.enable({

            apis: ["setTimeout"]

        });

        const deps = createDependencies();

        const closingStarted = createDeferred();

        let closeCallback;

        deps.server.close = callback => {

            closeCallback = callback;

            closingStarted.resolve();
        };

        const handler =
            createGracefulShutdown({

                ...deps,

                timeoutMs: 1000

            });

        const execution =
            handler.shutdown();

        try {

            await closingStarted.promise;

            context.mock.timers.tick(1000);

            assert.ok(

                deps.calls.includes(
                    "shutdown.timeout"
                )

            );

        } finally {

            closeCallback();

            await execution;

            context.mock.timers.reset();
        }
    });

});
