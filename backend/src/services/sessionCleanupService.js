
import prisma from "../config/database.js";

import {
    getSessionCleanupConfig
} from "../config/sessionCleanup.js";


// Calculate the expiration cutoff.
export function getSessionCleanupCutoff(
    retentionMs,
    now = new Date()
) {

    if (
        !(now instanceof Date) ||
        !Number.isFinite(now.getTime())
    ) {

        throw new Error(
            "Invalid cleanup reference time."
        );
    }

    if (
        !Number.isSafeInteger(retentionMs) ||
        retentionMs <= 0
    ) {

        throw new Error(
            "Invalid session retention period."
        );
    }

    const cutoff = new Date(

        now.getTime() - retentionMs

    );

    if (!Number.isFinite(cutoff.getTime())) {

        throw new Error(
            "Invalid session cleanup cutoff."
        );
    }

    return cutoff;
}


// Delete expired sessions in bounded batches.
export async function cleanupExpiredSessions({

    db = prisma,

    config = getSessionCleanupConfig(),

    now = new Date()

} = {}) {

    if (
        !Number.isSafeInteger(config.batchSize) ||
        config.batchSize < 1 ||
        config.batchSize > 1000 ||
        !Number.isSafeInteger(config.maxBatches) ||
        config.maxBatches < 1 ||
        config.maxBatches > 100
    ) {

        throw new Error(
            "Invalid session cleanup batch configuration."
        );
    }

    const cutoff = getSessionCleanupCutoff(

        config.retentionMs,

        now

    );

    if (!config.enabled) {

        return {

            skipped: true,

            cutoff,

            deletedSessions: 0,

            processedBatches: 0,

            reachedBatchLimit: false

        };
    }

    let deletedSessions = 0;

    let processedBatches = 0;


    for (
        let batch = 0;
        batch < config.maxBatches;
        batch += 1
    ) {

        // Select a bounded number of eligible sessions.
        const sessions = await db.session.findMany({

            where: {

                expiresAt: {

                    lte: cutoff

                }

            },

            select: {

                id: true

            },

            orderBy: [

                { expiresAt: "asc" },

                { id: "asc" }

            ],

            take: config.batchSize

        });


        // No eligible sessions remain.
        if (sessions.length === 0) {

            break;
        }


        const sessionIds = sessions.map(

            session => session.id

        );


        // Recheck expiration during the deletion.
        // Never delete records based only on selected IDs.
        const result = await db.session.deleteMany({

            where: {

                id: {

                    in: sessionIds

                },

                expiresAt: {

                    lte: cutoff

                }

            }

        });


        deletedSessions += result.count;

        processedBatches += 1;


        // A partial batch indicates that the query
        // found fewer records than the configured limit.
        if (sessions.length < config.batchSize) {

            break;
        }
    }


    return {

        skipped: false,

        cutoff,

        deletedSessions,

        processedBatches,

        reachedBatchLimit:
            processedBatches === config.maxBatches

    };
}
