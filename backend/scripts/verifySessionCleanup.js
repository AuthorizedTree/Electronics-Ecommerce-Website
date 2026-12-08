
import "dotenv/config";

import assert from "node:assert/strict";

import {
    randomBytes,
    randomUUID
} from "node:crypto";

import prisma from "../src/config/database.js";

import {
    hashPassword
} from "../src/utils/password.js";

import {
    getSessionCleanupConfig
} from "../src/config/sessionCleanup.js";

import {
    cleanupExpiredSessions
} from "../src/services/sessionCleanupService.js";


const DAY_MS = 24 * 60 * 60 * 1000;

const NOW = new Date();

const TEST_EMAIL =
    `cleanup-verification-${randomUUID()}@example.com`;

const ROLLBACK_SIGNAL =
    new Error("EXPECTED_VERIFICATION_ROLLBACK");


// Generate unique disposable token hashes.
function createTestHash() {

    return randomBytes(32).toString("hex");
}


// Create a date relative to the verification time.
function relativeDate(days) {

    return new Date(

        NOW.getTime() + days * DAY_MS

    );
}


async function verifySessionCleanup() {

    // Prevent execution outside local development.
    assert.equal(

        process.env.NODE_ENV,

        "development",

        "Verification requires the development environment."

    );


    // Verify that the configured database is local.
    const databaseUrl =
        new URL(process.env.DATABASE_URL);

    assert.ok(

        ["localhost", "127.0.0.1", "[::1]"]
            .includes(databaseUrl.hostname),

        "Verification requires a local database."

    );

    assert.equal(

        databaseUrl.pathname,

        "/electronics_ecommerce",

        "Unexpected database name."

    );


    assert.equal(

        getSessionCleanupConfig().enabled,

        false,

        "Disable automatic cleanup before verification."

    );


    const passwordHash = await hashPassword(

        randomBytes(32).toString("hex")

    );


    const config = getSessionCleanupConfig({

        SESSION_CLEANUP_ENABLED: "true",

        SESSION_CLEANUP_RETENTION_DAYS: "7",

        SESSION_CLEANUP_BATCH_SIZE: "2",

        SESSION_CLEANUP_MAX_BATCHES: "10"

    });


    let testUserId;

    const sessionIds = [];

    const historyIds = [];


    try {

        await prisma.$transaction(

            async transaction => {

                // Create a disposable customer.
                const user =
                    await transaction.user.create({

                        data: {

                            firstName: "Cleanup",

                            lastName: "Verification",

                            email: TEST_EMAIL,

                            passwordHash,

                            role: "CUSTOMER",

                            isActive: true,

                            emailVerified: false

                        }

                    });

                testUserId = user.id;

                console.log(
                    "[PASS] Temporary customer created."
                );


                const definitions = [

                    {

                        name: "active",

                        expiresAt: relativeDate(3),

                        revokedAt: null

                    },

                    {

                        name: "recently-expired",

                        expiresAt: relativeDate(-3),

                        revokedAt: null

                    },

                    {

                        name: "revoked-unexpired",

                        expiresAt: relativeDate(2),

                        revokedAt: NOW

                    },

                    {

                        name: "old-expired",

                        expiresAt: relativeDate(-10),

                        revokedAt: null

                    },

                    {

                        name: "retention-boundary",

                        expiresAt: relativeDate(-7),

                        revokedAt: null

                    }

                ];


                const fixtures = {};


                // Create disposable sessions and history.
                for (const definition of definitions) {

                    const session =
                        await transaction.session.create({

                            data: {

                                userId: user.id,

                                refreshTokenHash:
                                    createTestHash(),

                                expiresAt:
                                    definition.expiresAt,

                                revokedAt:
                                    definition.revokedAt

                            }

                        });


                    const history =
                        await transaction.refreshTokenHistory.create({

                            data: {

                                sessionId: session.id,

                                tokenHash:
                                    createTestHash(),

                                usedAt: relativeDate(-15)

                            }

                        });


                    sessionIds.push(session.id);

                    historyIds.push(history.id);


                    fixtures[definition.name] = {

                        sessionId: session.id,

                        historyId: history.id

                    };
                }


                const sessionsBefore =
                    await transaction.session.count({

                        where: {
                            userId: user.id
                        }

                    });


                const historyBefore =
                    await transaction.refreshTokenHistory.count({

                        where: {

                            sessionId: {
                                in: sessionIds
                            }

                        }

                    });


                assert.equal(sessionsBefore, 5);

                assert.equal(historyBefore, 5);

                console.log(
                    "[PASS] Five sessions and five history records created."
                );


                // Scope cleanup strictly to our test fixtures.
                // The real cleanup service still determines
                // expiration eligibility and batch processing.
                const scopedDatabase = {

                    session: {

                        findMany(options) {

                            return transaction.session.findMany({

                                ...options,

                                where: {

                                    AND: [

                                        options.where,

                                        {

                                            userId: user.id,

                                            id: {
                                                in: sessionIds
                                            }

                                        }

                                    ]

                                }

                            });
                        },


                        deleteMany(options) {

                            return transaction.session.deleteMany({

                                ...options,

                                where: {

                                    AND: [

                                        options.where,

                                        {

                                            userId: user.id,

                                            id: {
                                                in: sessionIds
                                            }

                                        }

                                    ]

                                }

                            });
                        }

                    }

                };


                // Execute the actual cleanup service.
                const result =
                    await cleanupExpiredSessions({

                        db: scopedDatabase,

                        config,

                        now: NOW

                    });


                assert.equal(

                    result.deletedSessions,

                    2

                );

                console.log(
                    "[PASS] Exactly two expired sessions deleted."
                );


                // Verify all protected sessions remain.
                for (const name of [

                    "active",

                    "recently-expired",

                    "revoked-unexpired"

                ]) {

                    const fixture =
                        fixtures[name];


                    const session =
                        await transaction.session.findUnique({

                            where: {

                                id: fixture.sessionId

                            }

                        });


                    const history =
                        await transaction.refreshTokenHistory.findUnique({

                            where: {

                                id: fixture.historyId

                            }

                        });


                    assert.ok(

                        session,

                        `${name} session was unexpectedly deleted.`

                    );

                    assert.ok(

                        history,

                        `${name} history was unexpectedly deleted.`

                    );

                    console.log(
                        `[PASS] ${name} session and history preserved.`
                    );
                }


                // Verify deleted sessions and cascading history.
                for (const name of [

                    "old-expired",

                    "retention-boundary"

                ]) {

                    const fixture =
                        fixtures[name];


                    const session =
                        await transaction.session.findUnique({

                            where: {

                                id: fixture.sessionId

                            }

                        });


                    const history =
                        await transaction.refreshTokenHistory.findUnique({

                            where: {

                                id: fixture.historyId

                            }

                        });


                    assert.equal(session, null);

                    assert.equal(history, null);

                    console.log(
                        `[PASS] ${name} session and history deleted.`
                    );
                }


                // Verify that the customer account remains.
                const preservedUser =
                    await transaction.user.findUnique({

                        where: {

                            id: user.id

                        }

                    });

                assert.ok(preservedUser);

                console.log(
                    "[PASS] Customer account preserved."
                );


                const sessionsAfter =
                    await transaction.session.count({

                        where: {
                            userId: user.id
                        }

                    });


                const historyAfter =
                    await transaction.refreshTokenHistory.count({

                        where: {

                            sessionId: {
                                in: sessionIds
                            }

                        }

                    });


                assert.equal(sessionsAfter, 3);

                assert.equal(historyAfter, 3);

                console.log(
                    "[PASS] Final session and history counts verified."
                );


                // Deliberately roll back all fixture changes.
                throw ROLLBACK_SIGNAL;

            },

            {

                maxWait: 5000,

                timeout: 30000

            }

        );

        throw new Error(
            "Verification transaction unexpectedly committed."
        );

    } catch (error) {

        if (error !== ROLLBACK_SIGNAL) {

            throw error;
        }

        console.log(
            "[PASS] Verification transaction rolled back."
        );
    }


    // Verify rollback from outside the transaction.
    const remainingUser =
        await prisma.user.findUnique({

            where: {
                id: testUserId
            }

        });


    const remainingSessions =
        await prisma.session.count({

            where: {

                id: {
                    in: sessionIds
                }

            }

        });


    const remainingHistory =
        await prisma.refreshTokenHistory.count({

            where: {

                id: {
                    in: historyIds
                }

            }

        });


    assert.equal(remainingUser, null);

    assert.equal(remainingSessions, 0);

    assert.equal(remainingHistory, 0);


    console.log(
        "[PASS] No disposable verification records remain."
    );

    console.log(
        "\nPostgreSQL session cleanup verification successful."
    );
}


try {

    await verifySessionCleanup();

} catch (error) {

    console.error(

        "Session cleanup verification failed:",

        error.message

    );

    process.exitCode = 1;

} finally {

    await prisma.$disconnect();
}
