
import axiosInstance from "./axiosInstance";

// Get current therapist subscription and usage.
export const getMySubscription = async () => {
    const response = await axiosInstance.get("/subscription/me");
    return response.data;
};

// Create Razorpay order for Pro or Premium.
export const createSubscriptionOrder = async (plan) => {
    const response = await axiosInstance.post(
        "/subscription/create-order",
        { plan }
    );

    return response.data;
};

// Verify successful Razorpay payment.
export const verifySubscriptionPayment = async (paymentDetails) => {
    const response = await axiosInstance.post(
        "/subscription/verify-payment",
        {
            razorpay_order_id: paymentDetails.razorpay_order_id,
            razorpay_payment_id: paymentDetails.razorpay_payment_id,
            razorpay_signature: paymentDetails.razorpay_signature,
        }
    );

    return response.data;
};

// Download subscription invoice PDF.
export const downloadSubscriptionInvoice = async (paymentId) => {
    const response = await axiosInstance.get(
        `/subscription/invoice/${paymentId}`,
        {
            responseType: "blob",
        }
    );

    const pdfBlob = new Blob(
        [response.data],
        { type: "application/pdf" }
    );

    const downloadUrl = window.URL.createObjectURL(pdfBlob);

    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = `UNFAZED-SUB-${paymentId}.pdf`;

    document.body.appendChild(link);
    link.click();

    link.remove();
    window.URL.revokeObjectURL(downloadUrl);
};
