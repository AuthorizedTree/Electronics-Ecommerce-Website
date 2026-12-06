
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
    randomBytes,
    randomUUID
} from "node:crypto";

import {
    createSession
} from "../../services/sessionService.js";

import {
    verifyAccessToken,
    hashRefreshToken
} from "../../utils/tokens.js";

const userId = randomUUID();

const config = {
    jwtSecret: randomBytes(64),
    issuer: "electronicshub-api",
    audience: "electronicshub-web",
    accessTokenSeconds: 900,
    refreshTokenMaxAge: 604800000
};

function createMockDependencies() {

    const calls = [];

    const db = {
        session: {

            async create(options) {

                calls.push(options);

                return {
                    id: options.data.id,
                    userId: options.data.userId,
                    expiresAt: options.data.expiresAt,
                    createdAt: new Date()
                };
            }
        }
    };

    return {
        db,
        config,
        calls
    };
}

describe("Session Service", () => {

    it("creates a session for the correct user", async () => {
        const dependencies =
            createMockDependencies();

        const result = await createSession(
            userId,
            dependencies
        );

        assert.equal(
            result.session.userId,
            userId
        );
    });

    it("generates an access token linked to the session", async () => {
        const result = await createSession(
            userId,
            createMockDependencies()
        );

        const payload = verifyAccessToken(
            result.accessToken,
            config
        );

        assert.equal(payload.sub, userId);

        assert.equal(
            payload.sid,
            result.session.id
        );
    });

    it("generates a valid refresh token", async () => {
        const result = await createSession(
            userId,
            createMockDependencies()
        );

        assert.match(
            result.refreshToken,
            /^[a-f0-9]{128}$/
        );
    });

    it("stores only the refresh token hash", async () => {
        const dependencies =
            createMockDependencies();

        const result = await createSession(
            userId,
            dependencies
        );

        const data =
            dependencies.calls[0].data;

        assert.equal(
            data.refreshTokenHash,
            hashRefreshToken(
                result.refreshToken
            )
        );

        assert.notEqual(
            data.refreshTokenHash,
            result.refreshToken
        );

        assert.equal(
            Object.hasOwn(data, "refreshToken"),
            false
        );
    });

    it("creates unique session identifiers", async () => {
        const dependencies =
            createMockDependencies();

        const first = await createSession(
            userId,
            dependencies
        );

        const second = await createSession(
            userId,
            dependencies
        );

        assert.notEqual(
            first.session.id,
            second.session.id
        );
    });

    it("propagates database failures", async () => {
        const dependencies =
            createMockDependencies();

        dependencies.db.session.create =
            async () => {
                throw new Error(
                    "Database unavailable"
                );
            };

        await assert.rejects(
            () => createSession(
                userId,
                dependencies
            ),
            /Database unavailable/
        );
    });
});
