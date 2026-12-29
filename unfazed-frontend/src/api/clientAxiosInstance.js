
import axios from "axios";

const clientAxiosInstance = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

clientAxiosInstance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("clientToken");

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

export default clientAxiosInstance;
