const fs = require("fs");
const path = require("path");
const axios = require("axios");
const { mergeState: crdtMergeState } = require("./enhancedWRSOSPrototype");

class WRSOSKernel {
    constructor(stateFilePath = "./worldState.json") {
        this.adapters = {};
        this.peers = [];
        this.stateFilePath = stateFilePath;
        this.worldState = this.loadState();
        console.log("WRS-OS Kernel (BPU v4.3 Enhanced) Initialized.");
    }

    loadState() {
        if (fs.existsSync(this.stateFilePath)) {
            const data = fs.readFileSync(this.stateFilePath, "utf8");
            return JSON.parse(data);
        } else {
            return {
                clinician: { docs: { "doc1": { id: "doc1", name: "Dr. Smith", isAuthenticated: false } } },
                client: { clients: { "client1": { id: "client1", name: "John Doe", healthCredits: 3400 } } },
                wallet: { accounts: { "doc1": { balance: 5000, zemstvos: 100 }, "client1": { balance: 3400, zemstvos: 50 } }, transactions: [] },
                network: { peers: [], status: "online" },
                governance: { proposals: [], votes: [], staked: {} },
                marketplace: { items: { "amoxicillin": { price: 50, stock: 100 }, "paracetamol": { price: 10, stock: 500 } } },
                analytics: { stvHistory: [], systemStats: { totalUsers: 2, totalTreatments: 0, totalRevenue: 0 } },
                patients: { 
                    "P001": { id: "P001", name: "Sarah Williams", vitals: { heartRate: 75, bp: "120/80" }, partograph: [], riskScore: 0 } 
                },
                labAI: { // BPU v4.3 Lab Subtab
                    samples: [],
                    searchIndex: []
                },
                agentAdmin: { // BPU v4.3 Admin Subtab
                    deployedAgents: [],
                    auditLogs: []
                },
                lastSync: null
            };
        }
    }

    saveState() {
        fs.writeFileSync(this.stateFilePath, JSON.stringify(this.worldState, null, 2), "utf8");
    }

    registerAdapter(adapterInstance) {
        this.adapters[adapterInstance.id] = adapterInstance;
        adapterInstance.connect(this);
    }

    async readState(query) {
        if (query.adapterId && this.adapters[query.adapterId]) {
            return await this.adapters[query.adapterId].read(query);
        }

        if (query.type === "ssd_discovery") {
            const p = this.worldState.patients[query.payload.patientId];
            if (!p) return { success: false, message: "Patient not found." };
            const report = p.partograph.length > 3 ? "🚨 SSD Warning: Potential labor obstruction detected." : "✅ SSD Status: Stable progress.";
            return { success: true, report };
        }
        
        if (query.domain && this.worldState[query.domain]) {
            if (query.id) return this.worldState[query.domain][query.id];
            return this.worldState[query.domain];
        }

        return null;
    }

    writeState(action, isRemote = false) {
        let result = { success: false, message: "Unknown action type" };
        const timestamp = Date.now();
        const nodeId = process.env.NODE_ID || "manus-cloud";

        switch (action.type) {
            case "lab_sample_insert": {
                const { patientId, sampleType, tests, metadata } = action.payload;
                const sample = { id: `SAMP-${timestamp}`, patientId, sampleType, tests, metadata, timestamp, status: "pending" };
                this.worldState.labAI.samples.push(sample);
                const stv = 15; // STV for lab insertion
                this.worldState.analytics.stvHistory.push({ domain: "labAI", event: "sample_insert", stv, timestamp, nodeId });
                result = { success: true, sampleId: sample.id, stv };
                break;
            }
            case "agent_deploy": {
                const { agentName, manifest } = action.payload;
                const agent = { name: agentName, manifest, deployedAt: timestamp, status: "active" };
                this.worldState.agentAdmin.deployedAgents.push(agent);
                this.worldState.agentAdmin.auditLogs.push({ event: "agent_deploy", agent: agentName, timestamp });
                const stv = 50; // High STV for deploying an agent
                this.worldState.analytics.stvHistory.push({ domain: "agentAdmin", event: "agent_deploy", stv, timestamp, nodeId });
                result = { success: true, stv };
                break;
            }
            // ... existing wallet/gov/partograph cases ...
            case "wallet_transaction": {
                const { accountId, amount, type, description } = action.payload;
                const account = this.worldState.wallet.accounts[accountId];
                if (account) {
                    account.balance += amount;
                    this.worldState.wallet.transactions.push({ accountId, amount, type, description, timestamp, nodeId });
                    const stv = Math.abs(amount) * 0.1;
                    this.worldState.analytics.stvHistory.push({ domain: "wallet", event: "transaction", stv, timestamp, nodeId });
                    result = { success: true, stv };
                }
                break;
            }
            case "partograph_update": {
                const { patientId, dilation, descent, contractions, laborHours } = action.payload;
                const patient = this.worldState.patients[patientId];
                if (patient) {
                    patient.partograph.push({ time: laborHours, dilation, descent, contractions, timestamp });
                    const stv = dilation < 4 ? 10 : 1;
                    this.worldState.analytics.stvHistory.push({ domain: "patients", event: "partograph", stv, timestamp, nodeId });
                    result = { success: true, stv };
                }
                break;
            }
            case "inventory_update": {
                const { facility, item, delta } = action.payload;
                if (!this.worldState.marketplace.items[item]) {
                    this.worldState.marketplace.items[item] = { price: 10, stock: 0 };
                }
                this.worldState.marketplace.items[item].stock += delta;
                const stv = Math.abs(delta) * 0.5;
                this.worldState.analytics.stvHistory.push({ domain: "marketplace", event: "inventory", stv, timestamp, nodeId });
                result = { success: true, stv };
                break;
            }
        }

        this.saveState();
        if (!isRemote && result.success) this.broadcast(action);
        return result;
    }

    async broadcast(action) {
        for (const peer of this.peers) {
            try { await axios.post(`${peer}/federate`, { action }); } catch (err) {}
        }
    }

    start() { console.log("WRS-OS Kernel started."); }
    stop() { this.saveState(); console.log("WRS-OS Kernel stopped."); }
}

module.exports = WRSOSKernel;
