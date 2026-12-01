
import { useState, useEffect } from "react";
import "./App.css";

function App() {
    const [status, setStatus] = useState("Connecting");
    const [message, setMessage] = useState(
        "Connecting to backend..."
    );

    useEffect(() => {
        fetch(`${import.meta.env.VITE_API_URL}/api/health`)
            .then((response) => {
                if (!response.ok) {
                    throw new Error("Backend request failed");
                }

                return response.json();
            })
            .then((data) => {
                setStatus("Connected");
                setMessage(data.message);
            })
            .catch((error) => {
                setStatus("Disconnected");
                setMessage(error.message);
            });
    }, []);

    return (
        <main className="container">
            <h1>Electronics E-Commerce</h1>

            <p>AI-Powered Computer Hardware Marketplace</p>

            <div className="status-card">
                <h2>System Status</h2>

                <p>Frontend: Running</p>

                <p>
                    Backend:{" "}
                    <span className={status.toLowerCase()}>
                        {status}
                    </span>
                </p>

                <p>{message}</p>
            </div>
        </main>
    );
}

export default App;
