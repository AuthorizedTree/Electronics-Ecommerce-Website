
import axios from "axios";

const api = axios.create({
    baseURL: `${import.meta.env.VITE_API_URL}/api`,
    timeout: 10000,
    headers: {
        "Content-Type": "application/json"
    }
});

// Response interceptor
api.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        console.error(
            "API request failed:",
            error.response?.data?.message || error.message
        );

        return Promise.reject(error);
    }
);

export default api;
