const axios = require("axios");

class StudioOSAdapter {
    constructor(studioOSApiUrl) {
        this.id = "studio-os-adapter";
        this.kernel = null;
        this.studioOSApiUrl = studioOSApiUrl; // Base URL for the Studio OS backend
        console.log(`Studio OS Adapter Initialized with API: ${this.studioOSApiUrl}`);
    }

    connect(kernelInstance) {
        this.kernel = kernelInstance;
        console.log("Studio OS Adapter connected to WRS-OS Kernel.");
    }

    async health() {
        try {
            const response = await axios.get(`${this.studioOSApiUrl}/health`);
            if (response.data.status === "ok") {
                return { status: "ok", message: "Studio OS Backend is healthy." };
            }
            return { status: "error", message: "Studio OS Backend health check failed." };
        } catch (error) {
            return { status: "error", message: `Studio OS API error: ${error.message}` };
        }
    }

    async read(query) {
        try {
            if (query.type === "studio_os_user") {
                const response = await axios.get(`${this.studioOSApiUrl}/users/${query.userId}`);
                return response.data;
            }
            if (query.type === "studio_os_account") {
                const response = await axios.get(`${this.studioOSApiUrl}/accounts/${query.accountId}`);
                return response.data;
            }
            // Add more read operations as needed for other Studio OS data
            return null;
        } catch (error) {
            console.error("Error reading from Studio OS API:", error.response?.data || error.message);
            return { success: false, message: error.message };
        }
    }

    async write(action) {
        try {
            if (action.type === "studio_os_transaction") {
                const { accountId, amount, type, description } = action.payload;
                const response = await axios.post(`${this.studioOSApiUrl}/transactions`, {
                    accountId, amount, type, description
                });
                return response.data;
            }
            if (action.type === "studio_os_user_auth") {
                const { userId, isAuthenticated } = action.payload;
                const response = await axios.post(`${this.studioOSApiUrl}/users/${userId}/auth`, {
                    isAuthenticated
                });
                return response.data;
            }
            // Add more write operations as needed for other Studio OS data
            return { success: false, message: "Unknown Studio OS write action type." };
        } catch (error) {
            console.error("Error writing to Studio OS API:", error.response?.data || error.message);
            return { success: false, message: error.message };
        }
    }
}

module.exports = StudioOSAdapter;
