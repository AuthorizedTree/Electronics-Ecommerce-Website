
import {
    describe,
    it
} from "node:test";

import assert from "node:assert/strict";

import {
    getSessionCleanupConfig
} from "../../config/sessionCleanup.js";

import {
    getSessionCleanupCutoff,
    cleanupExpiredSessions
} from "../../services/sessionCleanupService.js";


const DAY_MS = 24 * 60 * 60 * 1000;

const NOW = new Date(
    "2026-12-08T12:00:00Z"
);

const CUTOFF = new Date(
    NOW.getTime() - 7 * DAY_MS
);


function createConfig(overrides = {}) {

    return {

        ...getSessionCleanupConfig({}),

        ...overrides

    };
}


// Create a simulated Prisma database.
function createMockDatabase(initialSessions = []) {

    let sessions = initialSessions.map(
        session => ({ ...session })
    );

    const findCalls = [];

    const deleteCalls = [];

    const db = {

        session: {

            async findMany(options) {

                findCalls.push(options);

                const cutoff =
                    options.where.expiresAt.lte;

                return sessions

                    .filter(session =>

                        session.expiresAt <= cutoff

                    )

                    .sort((first, second) => {

                        const difference =
                            first.expiresAt -
                            second.expiresAt;

                        return difference ||

                            first.id.localeCompare(
                                second.id
                            );
                    })

                    .slice(0, options.take)

                    .map(session => ({

                        id: session.id

                    }));
            },


            async deleteMany(options) {

                deleteCalls.push(options);

                const ids =
                    options.where.id.in;

                const cutoff =
                    options.where.expiresAt.lte;

                const previousCount =
                    sessions.length;

                sessions = sessions.filter(
                    session => !(

                        ids.includes(session.id) &&

                        session.expiresAt <= cutoff

                    )
                );

                return {

                    count:
                        previousCount -
                        sessions.length

                };
            }

        }

    };

    return {

        db,

        findCalls,

        deleteCalls,

        getSessions: () => [...sessions]

    };
}


function createSession(
    id,
    daysFromNow,
    revokedAt = null
) {

    return {

        id,

        expiresAt: new Date(

            NOW.getTime() +
            daysFromNow * DAY_MS

        ),

        revokedAt

    };
}


describe("Session Cleanup Cutoff", () => {

    it("calculates a seven-day retention cutoff", () => {

        const cutoff =
            getSessionCleanupCutoff(
                7 * DAY_MS,
                NOW
            );

        assert.deepEqual(
            cutoff,
            CUTOFF
        );
    });


    it("supports a custom retention period", () => {

        const cutoff =
            getSessionCleanupCutoff(
                14 * DAY_MS,
                NOW
            );

        assert.deepEqual(

            cutoff,

            new Date(
                NOW.getTime() - 14 * DAY_MS
            )

        );
    });


    it("rejects an invalid reference date", () => {

        assert.throws(() => {

            getSessionCleanupCutoff(

                DAY_MS,

                new Date("invalid")

            );

        }, /Invalid cleanup reference time/);
    });


    it("rejects non-Date reference values", () => {

        assert.throws(() => {

            getSessionCleanupCutoff(

                DAY_MS,

                "2026-12-08"

            );

        }, /Invalid cleanup reference time/);
    });


    it("rejects zero retention periods", () => {

        assert.throws(() => {

            getSessionCleanupCutoff(0, NOW);

        }, /Invalid session retention period/);
    });


    it("rejects negative retention periods", () => {

        assert.throws(() => {

            getSessionCleanupCutoff(
                -DAY_MS,
                NOW
            );

        }, /Invalid session retention period/);
    });


    it("rejects non-finite retention periods", () => {

        assert.throws(() => {

            getSessionCleanupCutoff(
                Infinity,
                NOW
            );

        }, /Invalid session retention period/);
    });


    it("rejects out-of-range cutoff dates", () => {

        assert.throws(() => {

            getSessionCleanupCutoff(

                Number.MAX_SAFE_INTEGER,

                NOW

            );

        }, /Invalid session cleanup cutoff/);
    });

});


describe("Expired Session Cleanup Service", () => {

    it("skips cleanup when disabled", async () => {

        const mock = createMockDatabase();

        const result =
            await cleanupExpiredSessions({

                db: mock.db,

                config: createConfig({
                    enabled: false
                }),

                now: NOW

            });

        assert.equal(result.skipped, true);

        assert.equal(result.deletedSessions, 0);

        assert.equal(mock.findCalls.length, 0);

        assert.equal(mock.deleteCalls.length, 0);
    });


    it("handles an empty database", async () => {

        const mock = createMockDatabase();

        const result =
            await cleanupExpiredSessions({

                db: mock.db,

                config: createConfig(),

                now: NOW

            });

        assert.equal(result.skipped, false);

        assert.equal(result.deletedSessions, 0);

        assert.equal(result.processedBatches, 0);

        assert.equal(mock.deleteCalls.length, 0);
    });


    it("preserves active unexpired sessions", async () => {

        const mock = createMockDatabase([

            createSession("active", 3)

        ]);

        const result =
            await cleanupExpiredSessions({

                db: mock.db,

                config: createConfig(),

                now: NOW

            });

        assert.equal(result.deletedSessions, 0);

        assert.equal(
            mock.getSessions().length,
            1
        );
    });


    it("preserves recently expired sessions", async () => {

        const mock = createMockDatabase([

            createSession("recent", -3)

        ]);

        const result =
            await cleanupExpiredSessions({

                db: mock.db,

                config: createConfig(),

                now: NOW

            });

        assert.equal(result.deletedSessions, 0);

        assert.equal(
            mock.getSessions().length,
            1
        );
    });


    it("preserves revoked but unexpired sessions", async () => {

        const mock = createMockDatabase([

            createSession(
                "revoked",
                3,
                NOW
            )

        ]);

        const result =
            await cleanupExpiredSessions({

                db: mock.db,

                config: createConfig(),

                now: NOW

            });

        assert.equal(result.deletedSessions, 0);

        assert.equal(
            mock.getSessions().length,
            1
        );
    });


    it("deletes sessions beyond the retention period", async () => {

        const mock = createMockDatabase([

            createSession("old", -10)

        ]);

        const result =
            await cleanupExpiredSessions({

                db: mock.db,

                config: createConfig(),

                now: NOW

            });

        assert.equal(result.deletedSessions, 1);

        assert.equal(
            mock.getSessions().length,
            0
        );
    });


    it("deletes sessions exactly at the cutoff", async () => {

        const mock = createMockDatabase([

            createSession("boundary", -7)

        ]);

        const result =
            await cleanupExpiredSessions({

                db: mock.db,

                config: createConfig(),

                now: NOW

            });

        assert.equal(result.deletedSessions, 1);
    });


    it("preserves sessions one millisecond after the cutoff", async () => {

        const mock = createMockDatabase([

            {

                id: "near-boundary",

                expiresAt: new Date(
                    CUTOFF.getTime() + 1
                ),

                revokedAt: null

            }

        ]);

        const result =
            await cleanupExpiredSessions({

                db: mock.db,

                config: createConfig(),

                now: NOW

            });

        assert.equal(result.deletedSessions, 0);
    });


    it("only deletes eligible sessions from mixed records", async () => {

        const mock = createMockDatabase([

            createSession("active", 5),

            createSession("recent", -2),

            createSession("expired", -10),

            createSession("old-revoked", -15, NOW),

            createSession("active-revoked", 2, NOW)

        ]);

        const result =
            await cleanupExpiredSessions({

                db: mock.db,

                config: createConfig(),

                now: NOW

            });

        assert.equal(result.deletedSessions, 2);

        assert.deepEqual(

            mock.getSessions().map(
                session => session.id
            ).sort(),

            [
                "active",
                "active-revoked",
                "recent"
            ]

        );
    });


    it("retrieves only session identifiers", async () => {

        const mock = createMockDatabase([

            createSession("old", -10)

        ]);

        await cleanupExpiredSessions({

            db: mock.db,

            config: createConfig(),

            now: NOW

        });

        assert.deepEqual(

            mock.findCalls[0].select,

            { id: true }

        );
    });


    it("processes the oldest expired sessions first", async () => {

        const mock = createMockDatabase([

            createSession("newer", -8),

            createSession("oldest", -20),

            createSession("middle", -12)

        ]);

        await cleanupExpiredSessions({

            db: mock.db,

            config: createConfig({

                batchSize: 1,

                maxBatches: 1

            }),

            now: NOW

        });

        assert.deepEqual(

            mock.deleteCalls[0].where.id.in,

            ["oldest"]

        );
    });


    it("rechecks expiration when deleting records", async () => {

        const mock = createMockDatabase([

            createSession("old", -10)

        ]);

        await cleanupExpiredSessions({

            db: mock.db,

            config: createConfig(),

            now: NOW

        });

        assert.deepEqual(

            mock.deleteCalls[0].where.expiresAt,

            { lte: CUTOFF }

        );
    });


    it("processes multiple bounded batches", async () => {

        const mock = createMockDatabase([

            createSession("one", -10),

            createSession("two", -11),

            createSession("three", -12),

            createSession("four", -13),

            createSession("five", -14)

        ]);

        const result =
            await cleanupExpiredSessions({

                db: mock.db,

                config: createConfig({

                    batchSize: 2,

                    maxBatches: 10

                }),

                now: NOW

            });

        assert.equal(result.deletedSessions, 5);

        assert.equal(result.processedBatches, 3);

        assert.equal(
            result.reachedBatchLimit,
            false
        );
    });


    it("enforces the maximum batch count", async () => {

        const mock = createMockDatabase([

            createSession("one", -10),

            createSession("two", -11),

            createSession("three", -12),

            createSession("four", -13),

            createSession("five", -14)

        ]);

        const result =
            await cleanupExpiredSessions({

                db: mock.db,

                config: createConfig({

                    batchSize: 2,

                    maxBatches: 2

                }),

                now: NOW

            });

        assert.equal(result.deletedSessions, 4);

        assert.equal(result.processedBatches, 2);

        assert.equal(
            result.reachedBatchLimit,
            true
        );

        assert.equal(
            mock.getSessions().length,
            1
        );
    });


    it("stops after processing a partial batch", async () => {

        const mock = createMockDatabase([

            createSession("old", -10)

        ]);

        const result =
            await cleanupExpiredSessions({

                db: mock.db,

                config: createConfig({
                    batchSize: 500
                }),

                now: NOW

            });

        assert.equal(result.processedBatches, 1);

        assert.equal(mock.findCalls.length, 1);
    });


    it("uses a consistent cutoff throughout execution", async () => {

        const mock = createMockDatabase([

            createSession("one", -10),

            createSession("two", -11)

        ]);

        await cleanupExpiredSessions({

            db: mock.db,

            config: createConfig({
                batchSize: 1
            }),

            now: NOW

        });

        for (const call of mock.findCalls) {

            assert.deepEqual(

                call.where.expiresAt.lte,

                CUTOFF

            );
        }

        for (const call of mock.deleteCalls) {

            assert.deepEqual(

                call.where.expiresAt.lte,

                CUTOFF

            );
        }
    });


    it("uses the actual deleted record count", async () => {

        const db = {

            session: {

                async findMany() {

                    return [

                        { id: "already-deleted" }

                    ];
                },

                async deleteMany() {

                    return { count: 0 };
                }

            }

        };

        const result =
            await cleanupExpiredSessions({

                db,

                config: createConfig(),

                now: NOW

            });

        assert.equal(result.deletedSessions, 0);

        assert.equal(result.processedBatches, 1);
    });


    it("rejects invalid batch configuration", async () => {

        const mock = createMockDatabase();

        await assert.rejects(

            cleanupExpiredSessions({

                db: mock.db,

                config: createConfig({
                    batchSize: 0
                }),

                now: NOW

            }),

            /Invalid session cleanup batch configuration/

        );

        assert.equal(mock.findCalls.length, 0);
    });


    it("propagates database selection failures", async () => {

        const db = {

            session: {

                async findMany() {

                    throw new Error(
                        "Database unavailable"
                    );
                }

            }

        };

        await assert.rejects(

            cleanupExpiredSessions({

                db,

                config: createConfig(),

                now: NOW

            }),

            /Database unavailable/

        );
    });


    it("propagates database deletion failures", async () => {

        const db = {

            session: {

                async findMany() {

                    return [
                        { id: "expired" }
                    ];
                },

                async deleteMany() {

                    throw new Error(
                        "Deletion failed"
                    );
                }

            }

        };

        await assert.rejects(

            cleanupExpiredSessions({

                db,

                config: createConfig(),

                now: NOW

            }),

            /Deletion failed/

        );
    });

});
