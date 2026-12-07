
import {
    describe,
    it,
    expect,
    beforeEach,
    vi
} from "vitest";

import {
    AUTH_EVENTS,
    getAuthBoundary,
    advanceAuthBoundary,
    assertAuthBoundary,
    publishAuthEvent,
    subscribeToAuthEvents,
    runCoordinatedAuthOperation
} from "../../utils/authSessionCoordinator.js";

import {
    withAuthLock,
    createAuthSynchronizer
} from "../../utils/authSynchronization.js";

vi.mock(
    "../../utils/authSynchronization.js",
    async importOriginal => {

        const original = await importOriginal();

        return {

            ...original,

            withAuthLock: vi.fn(),

            createAuthSynchronizer: vi.fn(() => ({

                publish: vi.fn(() => true),

                subscribe: vi.fn(() => () => {})

            }))

        };
    }
);

describe("Authentication Session Coordinator", () => {

    beforeEach(() => {

        localStorage.clear();

        vi.clearAllMocks();

        withAuthLock.mockImplementation(
            operation => operation()
        );
    });

    it("generates a new authentication boundary", () => {

        const previous = getAuthBoundary();

        const next = advanceAuthBoundary();

        expect(next).not.toBe(previous);

        expect(getAuthBoundary()).toBe(next);
    });

    it("persists the boundary across browsing contexts", () => {

        const boundary = advanceAuthBoundary();

        expect(
            localStorage.getItem(
                "electronicshub-auth-boundary"
            )
        ).toBe(boundary);
    });

    it("accepts the current authentication boundary", () => {

        const boundary = getAuthBoundary();

        expect(
            () => assertAuthBoundary(boundary)
        ).not.toThrow();
    });

    it("rejects outdated authentication boundaries", () => {

        const previous = getAuthBoundary();

        advanceAuthBoundary();

        expect(
            () => assertAuthBoundary(previous)
        ).toThrow(
            "Authentication changed."
        );
    });

    it("detects authentication changes from another context", () => {

        const previous = getAuthBoundary();

        localStorage.setItem(

            "electronicshub-auth-boundary",

            "remote-authentication-change"

        );

        expect(
            () => assertAuthBoundary(previous)
        ).toThrow();
    });

    it("executes operations through the shared lock", async () => {

        const operation = vi.fn(
            async () => "success"
        );

        const result =
            await runCoordinatedAuthOperation(
                operation
            );

        expect(withAuthLock)
            .toHaveBeenCalledWith(operation);

        expect(result).toBe("success");
    });

    it("propagates operation failures", async () => {

        await expect(

            runCoordinatedAuthOperation(
                async () => {

                    throw new Error(
                        "Operation failed."
                    );
                }
            )

        ).rejects.toThrow(
            "Operation failed."
        );
    });

    it("publishes authentication events", () => {

        const result = publishAuthEvent(
            AUTH_EVENTS.SIGNED_IN
        );

        expect(result).toBe(true);

        const channel =
            createAuthSynchronizer.mock.results.at(-1)?.value;

        expect(channel).toBeDefined();

        expect(channel.publish)
            .toHaveBeenCalledWith(
                AUTH_EVENTS.SIGNED_IN
            );
    });

    it("returns an authentication event unsubscribe function", () => {

        const unsubscribe =
            subscribeToAuthEvents(vi.fn());

        expect(typeof unsubscribe)
            .toBe("function");

        unsubscribe();
    });

});
