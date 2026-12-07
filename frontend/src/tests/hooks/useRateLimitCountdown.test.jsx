
import {
    describe,
    it,
    expect,
    vi,
    beforeEach,
    afterEach
} from "vitest";

import {
    renderHook,
    act,
    cleanup
} from "@testing-library/react";

import useRateLimitCountdown
    from "../../hooks/useRateLimitCountdown.js";


describe("Rate Limit Countdown Hook", () => {

    beforeEach(() => {

        vi.useFakeTimers();

        vi.setSystemTime(
            new Date("2026-12-07T16:00:00Z")
        );
    });


    afterEach(() => {

        cleanup();

        vi.clearAllTimers();

        vi.useRealTimers();
    });


    it("starts without an active rate limit", () => {

        const { result } =
            renderHook(
                () => useRateLimitCountdown()
            );

        expect(result.current.isRateLimited)
            .toBe(false);

        expect(result.current.remainingSeconds)
            .toBe(0);
    });


    it("starts a countdown", () => {

        const { result } =
            renderHook(
                () => useRateLimitCountdown()
            );

        act(() => {

            result.current.startCountdown(900);
        });

        expect(result.current.isRateLimited)
            .toBe(true);

        expect(result.current.remainingSeconds)
            .toBe(900);

        expect(result.current.formattedCountdown)
            .toBe("15:00");
    });


    it("updates the remaining duration", () => {

        const { result } =
            renderHook(
                () => useRateLimitCountdown()
            );

        act(() => {

            result.current.startCountdown(60);
        });

        act(() => {

            vi.advanceTimersByTime(5000);
        });

        expect(result.current.remainingSeconds)
            .toBe(55);

        expect(result.current.formattedCountdown)
            .toBe("0:55");
    });


    it("ends the rate limit when the countdown expires", () => {

        const { result } =
            renderHook(
                () => useRateLimitCountdown()
            );

        act(() => {

            result.current.startCountdown(5);
        });

        act(() => {

            vi.advanceTimersByTime(5000);
        });

        expect(result.current.remainingSeconds)
            .toBe(0);

        expect(result.current.isRateLimited)
            .toBe(false);
    });


    it("calculates countdown progress", () => {

        const { result } =
            renderHook(
                () => useRateLimitCountdown()
            );

        act(() => {

            result.current.startCountdown(60);
        });

        act(() => {

            vi.advanceTimersByTime(30000);
        });

        expect(result.current.progress)
            .toBeCloseTo(50);
    });


    it("supports clearing an active countdown", () => {

        const { result } =
            renderHook(
                () => useRateLimitCountdown()
            );

        act(() => {

            result.current.startCountdown(60);
        });

        act(() => {

            result.current.clearCountdown();
        });

        expect(result.current.isRateLimited)
            .toBe(false);

        expect(result.current.remainingSeconds)
            .toBe(0);
    });


    it("rejects invalid countdown durations", () => {

        const { result } =
            renderHook(
                () => useRateLimitCountdown()
            );

        act(() => {

            expect(
                result.current.startCountdown(null)
            ).toBe(false);

            expect(
                result.current.startCountdown(-10)
            ).toBe(false);

            expect(
                result.current.startCountdown(0)
            ).toBe(false);
        });

        expect(result.current.isRateLimited)
            .toBe(false);
    });


    it("cleans up the interval when unmounted", () => {

        const {
            result,
            unmount
        } = renderHook(
            () => useRateLimitCountdown()
        );

        act(() => {

            result.current.startCountdown(60);
        });

        expect(
            vi.getTimerCount()
        ).toBe(1);

        unmount();

        expect(
            vi.getTimerCount()
        ).toBe(0);
    });

});
