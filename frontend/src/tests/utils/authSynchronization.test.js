
import {
    describe,
    it,
    expect,
    vi
} from "vitest";

import {
    AUTH_LOCK_NAME,
    AUTH_CHANNEL_NAME,
    AUTH_EVENTS,
    withAuthLock,
    createAuthSynchronizer
} from "../../utils/authSynchronization.js";


function createMockLockManager() {

    let queue = Promise.resolve();

    const request = vi.fn(
        (name, options, callback) => {

            const result = queue.then(
                () => callback()
            );

            queue = result.catch(
                () => {}
            );

            return result;
        }
    );

    return { request };
}


class MockBroadcastChannel {

    static instances = [];

    constructor(name) {

        this.name = name;

        this.listeners = new Set();

        this.postMessage = vi.fn();

        this.close = vi.fn();

        MockBroadcastChannel.instances.push(
            this
        );
    }

    addEventListener(type, listener) {

        if (type === "message") {

            this.listeners.add(listener);
        }
    }

    removeEventListener(type, listener) {

        if (type === "message") {

            this.listeners.delete(listener);
        }
    }

    emit(data) {

        for (const listener of this.listeners) {

            listener({ data });
        }
    }
}


function createChannelFixture() {

    const synchronizer =
        createAuthSynchronizer({

            Channel: MockBroadcastChannel

        });

    const channel =
        MockBroadcastChannel.instances.at(-1);

    return {

        synchronizer,

        channel

    };
}

describe("Authentication Lock", () => {

    it("requests the shared authentication lock", async () => {

        const lockManager =
            createMockLockManager();

        await withAuthLock(

            async () => "success",

            { lockManager }

        );

        expect(
            lockManager.request
        ).toHaveBeenCalledWith(

            AUTH_LOCK_NAME,

            { mode: "exclusive" },

            expect.any(Function)

        );
    });


    it("returns the result of the protected operation", async () => {

        const lockManager =
            createMockLockManager();

        const result = await withAuthLock(

            async () => "authenticated",

            { lockManager }

        );

        expect(result).toBe(
            "authenticated"
        );
    });


    it("serializes competing authentication operations", async () => {

        const lockManager =
            createMockLockManager();

        const events = [];

        let releaseFirst;

        const firstGate = new Promise(resolve => {

            releaseFirst = resolve;

        });

        const first = withAuthLock(

            async () => {

                events.push("first-start");

                await firstGate;

                events.push("first-end");
            },

            { lockManager }

        );

        const second = withAuthLock(

            async () => {

                events.push("second-start");

                events.push("second-end");
            },

            { lockManager }

        );

        await Promise.resolve();

        expect(events).toEqual([
            "first-start"
        ]);

        releaseFirst();

        await Promise.all([
            first,
            second
        ]);

        expect(events).toEqual([

            "first-start",

            "first-end",

            "second-start",

            "second-end"

        ]);
    });


    it("propagates authentication operation failures", async () => {

        const lockManager =
            createMockLockManager();

        await expect(

            withAuthLock(

                async () => {

                    throw new Error(
                        "Authentication failed."
                    );
                },

                { lockManager }

            )

        ).rejects.toThrow(
            "Authentication failed."
        );
    });


    it("allows subsequent operations after a failure", async () => {

        const lockManager =
            createMockLockManager();

        await expect(

            withAuthLock(

                async () => {

                    throw new Error(
                        "First operation failed."
                    );
                },

                { lockManager }

            )

        ).rejects.toThrow();

        const result = await withAuthLock(

            async () => "success",

            { lockManager }

        );

        expect(result).toBe("success");
    });


    it("rejects invalid authentication operations", async () => {

        await expect(

            withAuthLock(

                null,

                {
                    lockManager:
                        createMockLockManager()
                }

            )

        ).rejects.toBeInstanceOf(
            TypeError
        );
    });


    it("rejects unsafe uncoordinated operations", async () => {

        const operation = vi.fn();

        await expect(

            withAuthLock(

                operation,

                { lockManager: null }

            )

        ).rejects.toMatchObject({

            code: "AUTH_LOCK_UNAVAILABLE"

        });

        expect(operation)
            .not.toHaveBeenCalled();
    });

});

describe("Authentication Synchronization Channel", () => {

    it("creates the shared authentication channel", () => {

        const {
            synchronizer,
            channel
        } = createChannelFixture();

        expect(channel.name).toBe(
            AUTH_CHANNEL_NAME
        );

        expect(
            synchronizer.isAvailable
        ).toBe(true);

        synchronizer.close();
    });


    it("publishes valid authentication events", () => {

        const {
            synchronizer,
            channel
        } = createChannelFixture();

        const result =
            synchronizer.publish(
                AUTH_EVENTS.SIGNED_OUT
            );

        expect(result).toBe(true);

        expect(
            channel.postMessage
        ).toHaveBeenCalledWith({

            type: "SIGNED_OUT"

        });

        synchronizer.close();
    });


    it("rejects unsupported authentication events", () => {

        const {
            synchronizer,
            channel
        } = createChannelFixture();

        expect(

            synchronizer.publish(
                "UNKNOWN_EVENT"
            )

        ).toBe(false);

        expect(
            channel.postMessage
        ).not.toHaveBeenCalled();

        synchronizer.close();
    });


    it("delivers authentication events to subscribers", () => {

        const {
            synchronizer,
            channel
        } = createChannelFixture();

        const listener = vi.fn();

        synchronizer.subscribe(listener);

        channel.emit({

            type: AUTH_EVENTS.SIGNED_IN

        });

        expect(listener).toHaveBeenCalledWith({

            type: AUTH_EVENTS.SIGNED_IN

        });

        synchronizer.close();
    });


    it("notifies multiple subscribers", () => {

        const {
            synchronizer,
            channel
        } = createChannelFixture();

        const first = vi.fn();

        const second = vi.fn();

        synchronizer.subscribe(first);

        synchronizer.subscribe(second);

        channel.emit({

            type: AUTH_EVENTS.SIGNED_OUT

        });

        expect(first)
            .toHaveBeenCalledTimes(1);

        expect(second)
            .toHaveBeenCalledTimes(1);

        synchronizer.close();
    });


    it("supports unsubscribing from authentication events", () => {

        const {
            synchronizer,
            channel
        } = createChannelFixture();

        const listener = vi.fn();

        const unsubscribe =
            synchronizer.subscribe(listener);

        unsubscribe();

        channel.emit({

            type: AUTH_EVENTS.SESSION_REFRESHED

        });

        expect(listener)
            .not.toHaveBeenCalled();

        synchronizer.close();
    });


    it("ignores malformed incoming messages", () => {

        const {
            synchronizer,
            channel
        } = createChannelFixture();

        const listener = vi.fn();

        synchronizer.subscribe(listener);

        channel.emit(null);

        channel.emit("SIGNED_OUT");

        channel.emit({});

        channel.emit({

            type: "INVALID_EVENT"

        });

        expect(listener)
            .not.toHaveBeenCalled();

        synchronizer.close();
    });


    it("does not expose additional message properties", () => {

        const {
            synchronizer,
            channel
        } = createChannelFixture();

        const listener = vi.fn();

        synchronizer.subscribe(listener);

        channel.emit({

            type: AUTH_EVENTS.SIGNED_IN,

            accessToken: "unexpected-token",

            email: "unexpected@example.com"

        });

        expect(listener).toHaveBeenCalledWith({

            type: AUTH_EVENTS.SIGNED_IN

        });

        synchronizer.close();
    });


    it("continues notifying listeners after a listener failure", () => {

        const {
            synchronizer,
            channel
        } = createChannelFixture();

        synchronizer.subscribe(() => {

            throw new Error(
                "Listener failed."
            );
        });

        const listener = vi.fn();

        synchronizer.subscribe(listener);

        channel.emit({

            type: AUTH_EVENTS.SIGNED_OUT

        });

        expect(listener)
            .toHaveBeenCalledTimes(1);

        synchronizer.close();
    });


    it("closes the channel and clears subscriptions", () => {

        const {
            synchronizer,
            channel
        } = createChannelFixture();

        const listener = vi.fn();

        synchronizer.subscribe(listener);

        synchronizer.close();

        expect(channel.close)
            .toHaveBeenCalledTimes(1);

        expect(
            synchronizer.isAvailable
        ).toBe(false);

        channel.emit({

            type: AUTH_EVENTS.SIGNED_OUT

        });

        expect(listener)
            .not.toHaveBeenCalled();
    });


    it("prevents publication after closing the channel", () => {

        const {
            synchronizer,
            channel
        } = createChannelFixture();

        synchronizer.close();

        expect(

            synchronizer.publish(
                AUTH_EVENTS.SIGNED_IN
            )

        ).toBe(false);

        expect(channel.postMessage)
            .not.toHaveBeenCalled();
    });


    it("handles unavailable BroadcastChannel support", () => {

        const synchronizer =
            createAuthSynchronizer({

                Channel: null

            });

        expect(
            synchronizer.isAvailable
        ).toBe(false);

        expect(

            synchronizer.publish(
                AUTH_EVENTS.SIGNED_OUT
            )

        ).toBe(false);

        synchronizer.close();
    });


    it("rejects invalid event listeners", () => {

        const {
            synchronizer
        } = createChannelFixture();

        expect(

            () => synchronizer.subscribe(null)

        ).toThrow(TypeError);

        synchronizer.close();
    });

});
