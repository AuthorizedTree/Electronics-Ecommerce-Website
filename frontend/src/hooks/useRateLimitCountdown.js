
import {
    useState,
    useEffect,
    useCallback
} from "react";

import {
    getRemainingSeconds,
    formatRetryCountdown
} from "../utils/rateLimit.js";


export default function useRateLimitCountdown() {

    const [deadline, setDeadline] =
        useState(null);

    const [remainingSeconds, setRemainingSeconds] =
        useState(0);

    const [initialSeconds, setInitialSeconds] =
        useState(0);


    // Start a countdown using the server's waiting period
    const startCountdown = useCallback(seconds => {

        if (
            !Number.isSafeInteger(seconds) ||
            seconds <= 0
        ) {

            return false;
        }

        const nextDeadline =
            Date.now() + seconds * 1000;

        if (!Number.isSafeInteger(nextDeadline)) {

            return false;
        }

        setDeadline(nextDeadline);

        setRemainingSeconds(seconds);

        setInitialSeconds(seconds);

        return true;

    }, []);


    // Clear the current countdown
    const clearCountdown = useCallback(() => {

        setDeadline(null);

        setRemainingSeconds(0);

        setInitialSeconds(0);

    }, []);


    // Update the countdown while it is active
    useEffect(() => {

        if (deadline === null) {

            return;
        }

        const intervalId = setInterval(() => {

            const remaining =
                getRemainingSeconds(deadline);

            setRemainingSeconds(remaining);

            if (remaining === 0) {

                clearInterval(intervalId);

                setDeadline(null);
            }

        }, 1000);

        return () => {

            clearInterval(intervalId);
        };

    }, [deadline]);


    const isRateLimited =
        remainingSeconds > 0;

    const formattedCountdown =
        formatRetryCountdown(
            remainingSeconds
        );

    const progress =
        initialSeconds > 0

            ? Math.min(
                100,
                remainingSeconds /
                initialSeconds * 100
            )

            : 0;


    return {

        remainingSeconds,

        initialSeconds,

        isRateLimited,

        formattedCountdown,

        progress,

        startCountdown,

        clearCountdown

    };
}
