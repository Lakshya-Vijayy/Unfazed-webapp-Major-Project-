import { useEffect, useRef, useState } from "react";

import {
    getNotifications,
    markAllNotificationsAsRead,
} from "../../api/notificationApi";

import createChatSocket from "../../socket/socket";

function NotificationBell({ role = "therapist" }) {
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const notificationIdsRef = useRef(new Set());

    const fetchNotifications = async () => {
        try {
            const response = await getNotifications(role);

            const fetchedNotifications = response.data || [];

            notificationIdsRef.current = new Set(
                fetchedNotifications.map((item) => item._id)
            );

            setNotifications(fetchedNotifications);
            setUnreadCount(response.unreadCount || 0);
            setError("");
        } catch (err) {
            console.error("Notification loading failed:", err);

            setError(
                err.response?.data?.message ||
                "Unable to load notifications."
            );
        }
    };

    useEffect(() => {
        let socket;
        let cancelled = false;

        const initialize = async () => {
            setLoading(true);

            await fetchNotifications();

            if (cancelled) return;

            setLoading(false);

            socket = createChatSocket(role);

            const handleNewNotification = (notification) => {
                console.log("New real-time notification:", notification);

                if (notificationIdsRef.current.has(notification._id)) {
                    return;
                }

                notificationIdsRef.current.add(notification._id);

                setNotifications((previous) => [
                    notification,
                    ...previous,
                ]);

                if (!notification.isRead) {
                    setUnreadCount((previous) => previous + 1);
                }

                setError("");
            };

            socket.on("new_notification", handleNewNotification);

            socket.connect();
        };

        initialize();

        return () => {
            cancelled = true;

            if (socket) {
                socket.off("new_notification");
                socket.disconnect();
            }
        };
    }, [role]);

    const handleMarkAllAsRead = async () => {
        if (unreadCount === 0) return;

        setNotifications((previous) =>
            previous.map((notification) => ({
                ...notification,
                isRead: true,
            }))
        );

        setUnreadCount(0);

        try {
            await markAllNotificationsAsRead(role);
            setError("");
        } catch (err) {
            console.error(
                "Mark all notifications as read failed:",
                err
            );

            setError("Unable to update notifications.");

            await fetchNotifications();
        }
    };

    const handleBellClick = async () => {
        const shouldOpen = !isOpen;

        setIsOpen(shouldOpen);

        if (shouldOpen) {
            await handleMarkAllAsRead();
        }
    };

    return (
        <div className="relative">
            {/* Notification Bell */}
            <button
                type="button"
                onClick={handleBellClick}
                className="relative flex items-center justify-center w-11 h-11 rounded-full bg-[#FEF2E8] text-[#FF7F24] border border-[#FF7F24]/20 hover:bg-[#FF7F24] hover:text-white hover:shadow-lg hover:shadow-[#FF7F24]/20 transition-all duration-300"
                aria-label="Notifications"
                aria-expanded={isOpen}
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="21"
                    height="21"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                    <path d="M10 21h4" />
                </svg>

                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 flex items-center justify-center rounded-full bg-[#111111] text-white text-xs font-bold border-2 border-white">
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>

            {/* Notification Dropdown */}
            {isOpen && (
                <div className="absolute right-0 top-14 z-50 w-[min(370px,calc(100vw-2rem))] bg-white border border-[#E8DCD2] rounded-2xl shadow-2xl shadow-[#111111]/10 overflow-hidden">

                    {/* Header */}
                    <div className="relative bg-[#FEF2E8] px-5 py-5 border-b border-[#E8DCD2]">
                        <div className="flex items-center justify-between">
                            <div>
                                <div className="flex items-center gap-2">
                                    <div className="w-9 h-9 rounded-xl bg-[#FF7F24] text-white flex items-center justify-center">
                                        <svg
                                            xmlns="http://www.w3.org/2000/svg"
                                            width="19"
                                            height="19"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.8"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                        >
                                            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                                            <path d="M10 21h4" />
                                        </svg>
                                    </div>

                                    <h3 className="text-lg font-bold text-[#111111]">
                                        Notifications
                                    </h3>
                                </div>

                                <p className="text-xs text-[#777777] mt-2 ml-11">
                                    Stay updated with your activity
                                </p>
                            </div>

                            {unreadCount > 0 && (
                                <span className="bg-[#FF7F24] text-white text-xs font-bold px-3 py-1.5 rounded-full">
                                    {unreadCount} New
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Error */}
                    {error && (
                        <div className="mx-4 mt-4 p-3 rounded-xl bg-red-50 border border-red-100 text-red-600 text-xs">
                            {error}
                        </div>
                    )}

                    {/* Notification List */}
                    <div className="max-h-96 overflow-y-auto">

                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-12">
                                <div className="w-9 h-9 border-4 border-[#FEF2E8] border-t-[#FF7F24] rounded-full animate-spin" />

                                <p className="text-sm text-[#777777] mt-4">
                                    Loading notifications...
                                </p>
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
                                <div className="w-16 h-16 rounded-full bg-[#FEF2E8] flex items-center justify-center text-[#FF7F24]">
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        width="28"
                                        height="28"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.6"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                                        <path d="M10 21h4" />
                                    </svg>
                                </div>

                                <h4 className="text-[#111111] font-semibold mt-4">
                                    You're all caught up!
                                </h4>

                                <p className="text-sm text-[#888888] mt-1">
                                    New updates will appear here.
                                </p>
                            </div>
                        ) : (
                            notifications.map((notification) => (
                                <div
                                    key={notification._id}
                                    className={`relative px-5 py-4 border-b border-[#F3ECE6] transition-colors duration-200 hover:bg-[#FFFCF9] ${
                                        !notification.isRead
                                            ? "bg-[#FEF2E8]/60"
                                            : "bg-white"
                                    }`}
                                >
                                    <div className="flex items-start gap-3">

                                        <div
                                            className={`w-9 h-9 flex-shrink-0 rounded-xl flex items-center justify-center ${
                                                !notification.isRead
                                                    ? "bg-[#FF7F24] text-white"
                                                    : "bg-[#F5F1ED] text-[#888888]"
                                            }`}
                                        >
                                            <svg
                                                xmlns="http://www.w3.org/2000/svg"
                                                width="17"
                                                height="17"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="1.8"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                                                <path d="M10 21h4" />
                                            </svg>
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <h4 className="text-sm font-bold text-[#111111] break-words">
                                                    {notification.title}
                                                </h4>

                                                {!notification.isRead && (
                                                    <span className="w-2 h-2 rounded-full bg-[#FF7F24] flex-shrink-0" />
                                                )}
                                            </div>

                                            <p className="text-sm text-[#666666] mt-1 leading-relaxed break-words">
                                                {notification.message}
                                            </p>

                                            <p className="text-xs text-[#999999] mt-2">
                                                {new Date(
                                                    notification.createdAt
                                                ).toLocaleString("en-IN")}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}

                    </div>

                    {/* Footer */}
                    {notifications.length > 0 && (
                        <div className="px-5 py-3 bg-[#FFFCF9] border-t border-[#E8DCD2] flex items-center justify-between">
                            <span className="text-xs text-[#888888]">
                                {notifications.length} total notifications
                            </span>

                            <span className="text-xs font-semibold text-[#5EADB4]">
                                UNFAZED Updates
                            </span>
                        </div>
                    )}

                </div>
            )}
        </div>
    );
}

export default NotificationBell;
