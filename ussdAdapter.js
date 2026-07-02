class USSDAdapter {
    constructor() {
        this.id = "ussd-adapter";
        this.kernel = null;
        this.sessions = {}; // sessionID -> { patientId, lastAction }
        console.log("USSD Adapter Initialized.");
    }

    connect(kernelInstance) {
        this.kernel = kernelInstance;
        console.log("USSD Adapter connected to WRS-OS Kernel.");
    }

    async health() {
        return { status: "ok", message: "USSD Adapter is active." };
    }

    // Simulate USSD request (from a USSD gateway)
    async handleUSSDRequest(sessionId, phoneNumber, text) {
        console.log(`[USSD Event] Session: ${sessionId}, Input: ${text}`);
        
        if (!text || text === "") {
            return "CON Welcome to WRS-OS BPU-T1\n1. Check Inventory\n2. Patient Vitals\n3. SSD Report";
        }

        const parts = text.split("*");
        const mainOption = parts[0];

        if (mainOption === "1") {
            const facility = this.kernel.readState({ type: "facility_inventory", facilityId: "lodwar" });
            let response = "END Lodwar Inventory:\n";
            for (const [item, qty] of Object.entries(facility.inventory)) {
                response += `${item}: ${qty}\n`;
            }
            return response;
        }

        if (mainOption === "2") {
            if (parts.length === 1) {
                return "CON Enter Patient ID (e.g. P001):";
            }
            const patientId = parts[1].toUpperCase();
            const patient = this.kernel.readState({ type: "patient_info", patientId });
            if (patient) {
                return `END ${patient.name} (${patient.id})\nHR: ${patient.vitals.heartRate}\nBP: ${patient.vitals.bp}\nRisk: ${patient.riskScore}`;
            }
            return "END Patient not found.";
        }

        if (mainOption === "3") {
            if (parts.length === 1) {
                return "CON Enter Patient ID for SSD:";
            }
            const patientId = parts[1].toUpperCase();
            const report = this.kernel.discoverStateSpace(patientId);
            // USSD needs plain text and is often character-limited
            return `END SSD Report for ${patientId}:\n` + report.replace(/\*/g, "").substring(0, 160);
        }

        return "END Invalid option.";
    }

    async read(query) { return null; }
    async write(action) { return null; }
}

module.exports = USSDAdapter;
