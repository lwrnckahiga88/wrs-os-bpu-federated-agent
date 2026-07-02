require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const WRSOSKernel = require("./kernel");
const TelegramAdapter = require("./telegramAdapter");
const USSDAdapter = require("./ussdAdapter");
const StudioOSAdapter = require("./studioOSAdapter");
const PaediatricAdapter = require("./paediatricAdapter"); // New Adapter

const app = express();
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true })); // For USSD gateway requests

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const PEER_URLS = process.env.PEER_URLS ? process.env.PEER_URLS.split(",") : [];
const STUDIOOS_API_URL = process.env.STUDIOOS_API_URL || "http://localhost:8080"; // Default or environment variable

const kernel = new WRSOSKernel();
const telegramAdapter = new TelegramAdapter(TELEGRAM_BOT_TOKEN);
const ussdAdapter = new USSDAdapter();
const studioOSAdapter = new StudioOSAdapter(STUDIOOS_API_URL);
const paediatricAdapter = new PaediatricAdapter(); // New Adapter Instance

kernel.registerAdapter(telegramAdapter);
kernel.registerAdapter(ussdAdapter);
kernel.registerAdapter(studioOSAdapter);
kernel.registerAdapter(paediatricAdapter); // Add new adapter to kernel

// Add peers from environment
PEER_URLS.forEach(url => kernel.addPeer(url));

// Webhook endpoint for Telegram
app.post("/telegram", async (req, res) => {
    await telegramAdapter.handleTelegramUpdate(req.body);
    res.sendStatus(200);
});

// Endpoint for USSD Gateway
app.post("/ussd", async (req, res) => {
    const { sessionId, phoneNumber, text } = req.body;
    const response = await ussdAdapter.handleUSSDRequest(sessionId, phoneNumber, text);
    res.send(response);
});

// Federation endpoint for peer-to-peer sync
app.post("/federate", (req, res) => {
    const { action } = req.body;
    console.log(`Received federation sync: ${action.type}`);
    const result = kernel.writeState(action, true); 
    res.json(result);
});

// Studio OS Webhook/API endpoint (example - adjust as needed for actual Studio OS communication)
app.post("/studioos-event", async (req, res) => {
    const { eventType, payload } = req.body;
    console.log(`Received Studio OS event: ${eventType}`);
    // Example: Process a financial transaction from Studio OS
    if (eventType === "financial_transaction") {
        const result = kernel.writeState({ type: "financial_transaction", payload });
        res.json(result);
    } else if (eventType === "user_auth_update") {
        const result = kernel.writeState({ type: "user_auth_status", payload });
        res.json(result);
    } else {
        res.status(400).json({ success: false, message: "Unknown Studio OS event type." });
    }
});

// Status endpoint
app.get("/health", (req, res) => {
    res.json({ 
        status: "ok", 
        peers: kernel.peers.length,
        adapters: Object.keys(kernel.adapters)
    });
});

const PORT = process.env.PORT || 3000;

kernel.start();
app.listen(PORT, () => {
    console.log(`🌍 WRS-OS Federated Agent running on port ${PORT}`);
    console.log(`Adapters active: ${Object.keys(kernel.adapters).join(", ")}`);
});

process.on("SIGINT", () => {
    kernel.stop();
    process.exit();
});

process.on("SIGTERM", () => {
    kernel.stop();
    process.exit();
});
