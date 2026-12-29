import axiosInstance from "./axiosInstance";
import clientAxiosInstance from "./clientAxiosInstance";

const getApiInstance = (role) => {
    if (role === "therapist") {
        return axiosInstance;
    }

    if (role === "client") {
        return clientAxiosInstance;
    }

    throw new Error("Invalid notification recipient role.");
};

export const getNotifications = async (role, params = {}) => {
    const response = await getApiInstance(role).get(
        "/notifications",
        { params }
    );

    return response.data;
};

export const markNotificationAsRead = async (role, notificationId) => {
    const response = await getApiInstance(role).patch(
        `/notifications/${notificationId}/read`
    );

    return response.data;
};

export const markAllNotificationsAsRead = async (role) => {
    const response = await getApiInstance(role).patch(
        "/notifications/read-all"
    );

    return response.data;
};