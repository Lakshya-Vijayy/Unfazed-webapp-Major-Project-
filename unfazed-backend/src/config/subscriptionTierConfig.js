
const subscriptionTierConfig = {
    free: {
        name: "Free",
        price: 0,
        limits: {
            activeClients: 5,
            monthlySessions: 20,
            services: 2,
            sessionPackages: 1,
        },
        features: {
            basicAnalytics: true,
            advancedAnalytics: false,
            revenueReports: false,
            dataExport: false,
        },
    },

    pro: {
        name: "Pro",
        price: 799,
        limits: {
            activeClients: 20,
            monthlySessions: null,
            services: 10,
            sessionPackages: 5,
        },
        features: {
            basicAnalytics: true,
            advancedAnalytics: true,
            revenueReports: true,
            dataExport: true,
        },
    },

    premium: {
        name: "Premium",
        price: 1699,
        limits: {
            activeClients: 50,
            monthlySessions: null,
            services: null,
            sessionPackages: null,
        },
        features: {
            basicAnalytics: true,
            advancedAnalytics: true,
            revenueReports: true,
            dataExport: true,
        },
    },
};

module.exports = subscriptionTierConfig;
