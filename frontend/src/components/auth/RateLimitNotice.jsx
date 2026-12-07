
import {
    Clock
} from "lucide-react";


export default function RateLimitNotice({

    formattedCountdown,

    progress

}) {

    return (

        <div
            className="auth-rate-limit-notice"
        >

            <div className="auth-rate-limit-header">

                <Clock
                    size={20}
                    strokeWidth={2}
                    aria-hidden="true"
                />

                <div>

                    <h2>
                        Too many attempts
                    </h2>

                    <p role="status">
                        Please wait before trying again.
                    </p>

                </div>

            </div>

            <div
                className="auth-rate-limit-countdown"
                aria-label="Remaining waiting time"
                role="timer"
            >

                {formattedCountdown}

            </div>

            <div
                className="auth-rate-limit-progress"
                aria-hidden="true"
            >

                <div
                    className="auth-rate-limit-progress-fill"
                    style={{
                        width: `${progress}%`
                    }}
                />

            </div>

        </div>

    );
}
