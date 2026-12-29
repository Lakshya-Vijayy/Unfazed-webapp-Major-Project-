
import axiosInstance from "./axiosInstance";

export const getBasicAnalytics = async () => {
    const response = await axiosInstance.get("/analytics/basic");
    return response.data;
};

export const getAdvancedAnalytics = async () => {
    const response = await axiosInstance.get("/analytics/advanced");
    return response.data;
};

export const getRevenueAnalytics = async () => {
    const response = await axiosInstance.get("/analytics/revenue");
    return response.data;
};

export const exportAnalytics = async () => {
    const response = await axiosInstance.get("/analytics/export", {
        responseType: "blob",
    });

    return response.data;
};
