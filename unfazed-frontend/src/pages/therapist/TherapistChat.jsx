import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import axiosInstance from "../../api/axiosInstance";
import createChatSocket from "../../socket/socket";

function TherapistChat() {
    const { therapistId, clientId } = useParams();

    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState("");
    const [clientName, setClientName] = useState("Client");
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");
    const [connected, setConnected] = useState(false);

    const socketRef = useRef(null);
    const messagesContainerRef = useRef(null);
    const shouldScrollRef = useRef(true);

    const scrollToLatest = (behavior = "smooth") => {
        requestAnimationFrame(() => {
            const container = messagesContainerRef.current;

            if (container) {
                container.scrollTo({
                    top: container.scrollHeight,
                    behavior,
                });
            }
        });
    };

    const handleMessagesScroll = () => {
        const container = messagesContainerRef.current;

        if (!container) return;

        const distanceFromBottom =
            container.scrollHeight -
            container.scrollTop -
            container.clientHeight;

        shouldScrollRef.current = distanceFromBottom < 120;
    };

    useEffect(() => {
        if (shouldScrollRef.current) {
            scrollToLatest(messages.length <= 1 ? "auto" : "smooth");
        }
    }, [messages]);

    useEffect(() => {
        let active = true;
        let socket;

        const initializeChat = async () => {
            try {
                setLoading(true);
                setError("");

                const [chatResponse, clientResponse] =
                    await Promise.all([
                        axiosInstance.get(
                            `/chat/${therapistId}/${clientId}`
                        ),
                        axiosInstance.get(`/clients/${clientId}`),
                    ]);

                if (!active) return;

                const fetchedMessages =
                    chatResponse.data.messages ||
                    chatResponse.data.data ||
                    [];

                setMessages(fetchedMessages);
                shouldScrollRef.current = true;

                setClientName(
                    clientResponse.data.data?.name || "Client"
                );

                try {
                    await axiosInstance.patch(
                        `/chat/${therapistId}/${clientId}/read`
                    );
                } catch (err) {
                    console.error(
                        "Unable to mark messages as read:",
                        err
                    );
                }

                if (!active) return;

                socket = createChatSocket("therapist");
                socketRef.current = socket;

                socket.on("connect", () => {
                    if (!active) return;

                    setConnected(true);

                    socket.emit(
                        "join_chat",
                        {
                            therapistId,
                            clientId,
                        },
                        async (result) => {
                            if (!active) return;

                            if (!result?.success) {
                                setError(
                                    result?.message ||
                                    "Unable to join conversation."
                                );
                                return;
                            }

                            try {
                                await axiosInstance.patch(
                                    `/chat/${therapistId}/${clientId}/read`
                                );
                            } catch (err) {
                                console.error(
                                    "Unable to mark messages as read:",
                                    err
                                );
                            }

                            scrollToLatest("auto");
                        }
                    );
                });

                socket.on("new_message", (newMessage) => {
                    if (!active) return;

                    setMessages((previousMessages) => {
                        const alreadyExists = previousMessages.some(
                            (item) => item._id === newMessage._id
                        );

                        return alreadyExists
                            ? previousMessages
                            : [...previousMessages, newMessage];
                    });

                    if (newMessage.senderRole === "client") {
                        axiosInstance.patch(
                            `/chat/${therapistId}/${clientId}/read`
                        ).catch((err) => {
                            console.error(
                                "Unable to update read status:",
                                err
                            );
                        });
                    }
                });

                socket.on("messages_read", (data) => {
                    if (
                        !active ||
                        data?.readerRole !== "client" ||
                        data?.therapistId !== therapistId ||
                        data?.clientId !== clientId
                    ) {
                        return;
                    }

                    setMessages((previousMessages) =>
                        previousMessages.map((item) =>
                            item.senderRole === "therapist"
                                ? { ...item, isRead: true }
                                : item
                        )
                    );
                });

                socket.on("connect_error", (err) => {
                    if (active) {
                        setConnected(false);
                        setError(
                            err.message || "Chat connection failed."
                        );
                    }
                });

                socket.on("disconnect", () => {
                    if (active) {
                        setConnected(false);
                    }
                });

                socket.connect();

            } catch (err) {
                console.error("Chat initialization error:", err);

                if (active) {
                    setError(
                        err.response?.data?.message ||
                        "Unable to load conversation."
                    );
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        initializeChat();

        return () => {
            active = false;

            if (socket) {
                socket.removeAllListeners();
                socket.disconnect();
            }

            socketRef.current = null;
        };
    }, [therapistId, clientId]);

    const handleSendMessage = (e) => {
        e.preventDefault();

        const trimmedMessage = message.trim();
        const socket = socketRef.current;

        if (!trimmedMessage || !socket || !connected || sending) {
            return;
        }

        if (trimmedMessage.length > 3000) {
            setError("Message cannot exceed 3000 characters.");
            return;
        }

        setSending(true);
        setError("");

        socket.emit(
            "send_message",
            {
                therapistId,
                clientId,
                message: trimmedMessage,
            },
            (result) => {
                setSending(false);

                if (!result?.success) {
                    setError(
                        result?.message || "Message could not be sent."
                    );
                    return;
                }

                setMessages((previousMessages) => {
                    const alreadyExists = previousMessages.some(
                        (item) => item._id === result.data._id
                    );

                    return alreadyExists
                        ? previousMessages
                        : [...previousMessages, result.data];
                });

                shouldScrollRef.current = true;
                setMessage("");
            }
        );
    };

    const formatMessageTime = (date) => {
        return new Date(date).toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    if (loading) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-white">
                <div className="w-12 h-12 rounded-xl bg-[#FEF2E8] flex items-center justify-center mb-4">
                    <div className="w-6 h-6 border-[3px] border-[#FF7F24]/20 border-t-[#FF7F24] rounded-full animate-spin" />
                </div>

                <p className="text-[#111111] font-bold">
                    Preparing your conversation
                </p>

                <p className="text-sm text-gray-400 mt-1">
                    Just a moment...
                </p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white relative overflow-hidden">

            {/* Decorative background */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-[#FEF2E8] rounded-full blur-3xl opacity-70 -translate-y-1/2 translate-x-1/3 pointer-events-none" />

            <div className="absolute bottom-0 left-0 w-64 h-64 bg-[#BCE2EA]/30 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 py-6 md:py-8">

                {/* Page heading */}
                <div className="flex items-center justify-between mb-5">
                    <div>
                        <h1 className="text-2xl font-extrabold text-[#111111] tracking-tight">
                            Messages<span className="text-[#FF7F24]">.</span>
                        </h1>

                        <p className="text-xs text-gray-500 mt-1">
                            Your personal space for meaningful conversations.
                        </p>
                    </div>

                    <div className="hidden sm:flex items-center gap-2 px-3 py-2 bg-white border border-gray-100 rounded-full shadow-sm">
                        <span
                            className={`w-2 h-2 rounded-full ${
                                connected ? "bg-green-500" : "bg-gray-400"
                            }`}
                        />

                        <span className="text-xs font-semibold text-gray-600">
                            {connected ? "Online" : "Offline"}
                        </span>
                    </div>
                </div>

                {/* Main chat panel */}
                <div className="bg-white rounded-2xl border border-[#F0E6DD] shadow-[0_12px_40px_rgba(17,17,17,0.08)] overflow-hidden">

                    {/* Client header */}
                    <div className="px-4 md:px-6 py-4 bg-gradient-to-r from-[#FEF2E8] via-white to-[#FFF8F2] border-b border-[#F0E6DD]">

                        <div className="flex items-center gap-3">
                            <div className="relative">
                                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#FF7F24] to-[#FAA21E] flex items-center justify-center text-white text-xl font-bold shadow-md shadow-[#FF7F24]/20">
                                    {clientName.charAt(0).toUpperCase()}
                                </div>

                                <span
                                    className={`absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-white ${
                                        connected ? "bg-green-500" : "bg-gray-400"
                                    }`}
                                />
                            </div>

                            <div className="flex-1 min-w-0">
                                <h2 className="text-base font-bold text-[#111111] truncate">
                                    {clientName}
                                </h2>

                                <p className="text-xs text-gray-500 mt-0.5">
                                    Your client
                                </p>
                            </div>

                            <div className="hidden md:flex items-center gap-2 bg-white/80 border border-[#E8DCD2] rounded-lg px-3 py-2">
                                <span className="text-[#5EADB4]">🔒</span>
                                <span className="text-xs font-semibold text-gray-600">
                                    Private chat
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Chat area */}
                    <div
                        ref={messagesContainerRef}
                        onScroll={handleMessagesScroll}
                        className="h-[52vh] min-h-[300px] max-h-[500px] overflow-y-auto px-4 py-5 md:px-6 md:py-6 space-y-4 bg-[#FFFCF9]"
                    >
                        {messages.length === 0 ? (
                            <div className="h-full min-h-[250px] flex flex-col items-center justify-center text-center">
                                <div className="relative mb-4">
                                    <div className="w-16 h-16 rounded-2xl bg-[#FEF2E8] flex items-center justify-center text-3xl">
                                        💬
                                    </div>

                                    <span className="absolute -top-2 -right-2 w-6 h-6 bg-[#BCE2EA] rounded-full flex items-center justify-center text-xs">
                                        ✦
                                    </span>
                                </div>

                                <h3 className="text-lg font-bold text-[#111111]">
                                    It's nice to connect!
                                </h3>

                                <p className="text-xs text-gray-500 mt-2 max-w-xs leading-relaxed">
                                    Start a conversation with {clientName}.
                                    Your messages will appear here.
                                </p>

                                <div className="mt-4 px-3 py-2 rounded-full bg-white border border-[#F0E6DD] text-[11px] text-gray-500">
                                    A little conversation can be a good beginning.
                                </div>
                            </div>
                        ) : (
                            messages.map((item) => {
                                const isMine =
                                    item.senderRole === "therapist";

                                return (
                                    <div
                                        key={item._id}
                                        className={`flex ${
                                            isMine
                                                ? "justify-end"
                                                : "justify-start"
                                        }`}
                                    >
                                        <div
                                            className={`max-w-[85%] sm:max-w-[70%] rounded-2xl px-4 py-3 ${
                                                isMine
                                                    ? "bg-gradient-to-br from-[#FF7F24] to-[#F79542] text-white rounded-br-md shadow-md shadow-[#FF7F24]/10"
                                                    : "bg-white text-[#111111] border border-[#F0E6DD] rounded-bl-md shadow-sm"
                                            }`}
                                        >
                                            <p className="text-sm leading-6 whitespace-pre-wrap break-words">
                                                {item.message}
                                            </p>

                                            <div className="flex items-center justify-end gap-2 mt-2">
                                                <span
                                                    className={`text-[10px] font-medium ${
                                                        isMine
                                                            ? "text-white/75"
                                                            : "text-gray-400"
                                                    }`}
                                                >
                                                    {formatMessageTime(
                                                        item.createdAt
                                                    )}
                                                </span>

                                                {isMine && (
                                                    <span
                                                        className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                                                            item.isRead
                                                                ? "text-[#BCE2EA]"
                                                                : "text-white/80"
                                                        }`}
                                                    >
                                                        {item.isRead ? (
                                                            <>
                                                                <span className="text-sm tracking-[-3px] pr-1">
                                                                    ✓✓
                                                                </span>
                                                                <span>Read</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <span className="text-sm">
                                                                    ✓
                                                                </span>
                                                                <span>Sent</span>
                                                            </>
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    {/* Error message */}
                    {error && (
                        <div className="mx-4 mt-3 px-3 py-2 rounded-lg bg-red-50 border border-red-100 text-xs text-red-600">
                            {error}
                        </div>
                    )}

                    {/* Message composer */}
                    <form
                        onSubmit={handleSendMessage}
                        className="p-3 md:px-5 md:py-4 bg-white border-t border-[#F0E6DD]"
                    >
                        <div className="flex items-center gap-2 bg-[#FFFCF9] border border-[#E8DCD2] rounded-xl p-1.5 focus-within:border-[#5EADB4] focus-within:ring-4 focus-within:ring-[#5EADB4]/10 transition-all">
                            <input
                                type="text"
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Type your message here..."
                                maxLength={3000}
                                disabled={!connected || sending}
                                className="flex-1 min-w-0 bg-transparent border-0 px-3 py-2 text-sm text-[#111111] placeholder:text-gray-400 outline-none focus:ring-0 disabled:opacity-50"
                            />

                            <button
                                type="submit"
                                disabled={
                                    !connected ||
                                    sending ||
                                    !message.trim()
                                }
                                className="flex items-center justify-center gap-2 bg-[#FF7F24] hover:bg-[#111111] disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed text-white px-5 py-2.5 rounded-lg font-bold text-xs transition-all duration-300 shadow-sm"
                                style={{ color: "#FFFFFF" }}
                            >
                                {sending ? (
                                    <>
                                        <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                                        <span>Sending</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Send</span>
                                        <span>➤</span>
                                    </>
                                )}
                            </button>
                        </div>

                        <div className="flex items-center justify-between mt-2 px-1">
                            <p className="text-[10px] text-gray-400">
                                🔒 Your conversation is private.
                            </p>

                            <p className="text-[10px] text-gray-400">
                                {message.length}/3000
                            </p>
                        </div>
                    </form>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-center gap-2 mt-5">
                    <span className="w-5 h-px bg-[#E8DCD2]" />

                    <p className="text-[10px] font-semibold tracking-[2px] text-gray-400">
                        UNFAZED
                    </p>

                    <span className="w-5 h-px bg-[#E8DCD2]" />
                </div>
            </div>
        </div>
    );
}

export default TherapistChat;
