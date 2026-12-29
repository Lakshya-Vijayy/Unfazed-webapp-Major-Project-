
import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_API_BASE_URL.replace(/\/api\/?$/, "");

const createChatSocket = (role) => {
    const token =
        role === "therapist"
            ? localStorage.getItem("token")
            : role === "client"
                ? localStorage.getItem("clientToken")
                : null;

    if (!token) {
        throw new Error("Authentication token not found.");
    }

    return io(SOCKET_URL, {
        auth: {
            token,
        },
        transports: ["websocket"],
        autoConnect: false,
    });
};

export default createChatSocket;
