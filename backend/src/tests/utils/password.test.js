
import { describe, it } from "node:test";
import assert from "node:assert/strict";

import argon2 from "argon2";

import {
    hashPassword,
    verifyPassword,
    needsPasswordRehash
} from "../../utils/password.js";

const TEST_PASSWORD = "ExamplePassword123!";

describe("Password Security Utility", () => {

    it("generates an Argon2id password hash", async () => {
        const hash = await hashPassword(TEST_PASSWORD);

        assert.ok(
            hash.startsWith("$argon2id$")
        );
    });

    it("does not store plaintext passwords", async () => {
        const hash = await hashPassword(TEST_PASSWORD);

        assert.notEqual(hash, TEST_PASSWORD);
        assert.equal(
            hash.includes(TEST_PASSWORD),
            false
        );
    });

    it("generates different hashes for identical passwords", async () => {
        const firstHash =
            await hashPassword(TEST_PASSWORD);

        const secondHash =
            await hashPassword(TEST_PASSWORD);

        assert.notEqual(firstHash, secondHash);
    });

    it("verifies the correct password", async () => {
        const hash =
            await hashPassword(TEST_PASSWORD);

        const result = await verifyPassword(
            TEST_PASSWORD,
            hash
        );

        assert.equal(result, true);
    });

    it("rejects an incorrect password", async () => {
        const hash =
            await hashPassword(TEST_PASSWORD);

        const result = await verifyPassword(
            "IncorrectPassword!",
            hash
        );

        assert.equal(result, false);
    });

    it("rejects invalid hash formats", async () => {
        const result = await verifyPassword(
            TEST_PASSWORD,
            "invalid-hash"
        );

        assert.equal(result, false);
    });

    it("rejects empty passwords", async () => {
        await assert.rejects(
            () => hashPassword(""),
            /Password cannot be empty/
        );
    });

    it("rejects non-string passwords", async () => {
        await assert.rejects(
            () => hashPassword(123456),
            TypeError
        );
    });

    it("rejects null passwords", async () => {
        await assert.rejects(
            () => hashPassword(null),
            TypeError
        );
    });

    it("rejects excessively large passwords", async () => {
        const largePassword = "a".repeat(1025);

        await assert.rejects(
            () => hashPassword(largePassword),
            /maximum allowed size/
        );
    });

    it("supports Unicode passwords", async () => {
        const password = "Secure密码🔐123!";

        const hash = await hashPassword(password);

        assert.equal(
            await verifyPassword(password, hash),
            true
        );
    });

    it("does not rehash current password hashes", async () => {
        const hash =
            await hashPassword(TEST_PASSWORD);

        assert.equal(
            needsPasswordRehash(hash),
            false
        );
    });

    it("detects outdated hashing parameters", async () => {
        const oldHash = await argon2.hash(
            TEST_PASSWORD,
            {
                type: argon2.argon2id,
                memoryCost: 19456,
                timeCost: 2,
                parallelism: 1
            }
        );

        assert.equal(
            needsPasswordRehash(oldHash),
            true
        );
    });

    it("identifies unsupported hash formats", () => {
        assert.equal(
            needsPasswordRehash("invalid-hash"),
            true
        );
    });

    it("uses the configured security parameters", async () => {
        const hash =
            await hashPassword(TEST_PASSWORD);

        assert.ok(
            hash.includes("m=65536,t=3,p=1")
        );
    });
});
