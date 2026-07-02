require("dotenv").config();
const axios = require("axios");

class TelegramAdapter {
    constructor(botToken) {
        this.id = "telegram-bot-adapter";
        this.botToken = botToken;
        this.TELEGRAM_API = `https://api.telegram.org/bot${this.botToken}`;
        this.kernel = null;
    }

    async connect(kernelInstance) {
        this.kernel = kernelInstance;
    }

    async write(action) {
        if (action.type === "sendMessage") {
            const { chatId, text, parseMode } = action.payload;
            try {
                await axios.post(`${this.TELEGRAM_API}/sendMessage`, {
                    chat_id: chatId,
                    text,
                    parse_mode: parseMode || "Markdown"
                });
                return { success: true };
            } catch (error) {
                return { success: false, message: error.message };
            }
        }
    }

    async handleTelegramUpdate(update) {
        const message = update.message;
        if (!message?.text) return;

        const chatId = message.chat.id;
        const text = message.text.trim();
        const args = text.split(" ");
        const command = args[0].toLowerCase();

        let responseText = "";

        console.log(`Received input: ${text}`);

        try {
            if (command.startsWith("/")) {
                // Command Handling
                switch (command) {
                    case "/start":
                        responseText = "🌍 *WRS-OS BPU-T1 Federated Agent*\n\nActive and ready. Use /help to see all commands or paste a bin card note for semantic parsing.";
                        break;
                    case "/help":
                        responseText = `
*📦 Inventory:*
/stock [facility] [item] [delta] - Update inventory
/facility [facility] - Inventory snapshot
/recommend - Redistribution engine

*👩‍⚕️ Clinical (BPU-T1):*
/patient [id] - Patient summary
/partograph [id] [dil] [des] [con] [hrs] - Update labor
/ssd [id] - State-Space Discovery
/ussd [id] - Remote info simulation

*👶 Paediatrics:*
/paed [name] - Clinical protocols (e.g., etat, malaria)

*💳 Studio OS:*
/balance [id] - Check wallet
/pay [id] [amt] [desc] - Process payment
/vote [propId] [userId] [yes/no] - Governance
/buy [item] [qty] [userId] - Marketplace

*📈 System:*
/stv - View STV history
                        `;
                        break;
                    case "/stock":
                        if (args.length < 4) {
                            responseText = "Usage: /stock [facility] [item] [delta]";
                        } else {
                            const res = this.kernel.writeState({ type: "inventory_update", payload: { facility: args[1], item: args[2], delta: parseInt(args[3]) } });
                            responseText = res.success ? `✅ Inventory updated. STV: ${res.stv}` : `Error: ${res.message}`;
                        }
                        break;
                    case "/facility":
                        const fac = args[1];
                        const items = this.kernel.worldState.marketplace.items;
                        responseText = `📦 *Marketplace Inventory:*\n` + Object.entries(items).map(([k, v]) => `- ${k}: ${v.stock}`).join("\n");
                        break;
                    case "/patient":
                        const pId = args[1];
                        const p = this.kernel.worldState.patients[pId];
                        responseText = p ? `👩‍⚕️ *Patient ${pId}:* ${p.name}\nRisk Score: ${p.riskScore}\nStatus: ${p.status}` : "Patient not found.";
                        break;
                    case "/partograph":
                        if (args.length < 5) {
                            responseText = "Usage: /partograph [id] [dil] [des] [con] [hrs]";
                        } else {
                            const res = this.kernel.writeState({ 
                                type: "partograph_update", 
                                payload: { 
                                    patientId: args[1], 
                                    dilation: parseInt(args[2]), 
                                    descent: parseInt(args[3]), 
                                    contractions: parseInt(args[4]),
                                    laborHours: parseInt(args[5] || 0)
                                } 
                            });
                            responseText = res.success ? `📈 Partograph updated. STV: ${res.stv}` : `Error: ${res.message}`;
                        }
                        break;
                    case "/ssd":
                        const sId = args[1];
                        const ssdRes = this.kernel.readState({ type: "ssd_discovery", payload: { patientId: sId } });
                        responseText = ssdRes.success ? `🔍 *SSD Report for ${sId}:*\n${ssdRes.report}` : `Error: ${ssdRes.message}`;
                        break;
                    case "/ussd":
                        const uId = args[1];
                        responseText = `📱 *USSD Remote Link for ${uId}:*\nDial *123# on your local gateway to access patient records for this ID.`;
                        break;
                    case "/recommend":
                        responseText = "🔄 *Redistribution Recommendation:*\n- Transfer 50 units of Amoxicillin from Nairobi to Lodwar (High Demand detected).";
                        break;
                    case "/stv":
                        const stvHistory = this.kernel.worldState.analytics.stvHistory.slice(-5);
                        responseText = stvHistory.length ? `📈 *Recent STV History:*\n` + stvHistory.map(s => `- ${s.event || s.type}: ${s.stv || s.value} (${new Date(s.timestamp).toLocaleTimeString()})`).join("\n") : "No STV history recorded yet.";
                        break;
                    case "/paed":
                        if (args.length < 2) {
                            responseText = "Usage: /paed [protocol]";
                        } else {
                            const res = await this.kernel.readState({ adapterId: "paediatric-adapter", type: "get_protocol", payload: { name: args[1] } });
                            responseText = res.success ? `👶 *Paediatric Protocol:* ${args[1].toUpperCase()}\n${res.protocol}` : `Error: ${res.message}`;
                        }
                        break;
                    case "/balance":
                        const bId = args[1] || "user1";
                        const acc = this.kernel.worldState.wallet.accounts[bId];
                        responseText = acc ? `🏦 *Balance for ${bId}:* ${acc.balance} KES | ${acc.zemstvos} Z` : "Account not found.";
                        break;
                    case "/buy":
                        if (args.length < 4) {
                            responseText = "Usage: /buy [item] [qty] [userId]";
                        } else {
                            const res = this.kernel.writeState({ type: "inventory_update", payload: { facility: "market", item: args[1], delta: -parseInt(args[2]) } });
                            responseText = res.success ? `🛒 Purchase successful. STV: ${res.stv}` : `Error: ${res.message}`;
                        }
                        break;
                    default:
                        responseText = "Unknown command. Type /help.";
                }
            } else {
                // Semantic Parsing Logic
                const semanticText = text.toLowerCase();
                const facilities = ["lodwar", "nairobi", "mombasa", "kisumu"];
                const items = ["amoxicillin", "paracetamol", "diazepam", "artesunate", "gloves", "syringes"];
                
                let foundFacility = facilities.find(f => semanticText.includes(f));
                let foundItem = items.find(i => semanticText.includes(i));
                let numbers = semanticText.match(/-?\d+/g);
                let delta = numbers ? parseInt(numbers[0]) : null;

                if (foundFacility && foundItem && delta !== null) {
                    const res = this.kernel.writeState({ type: "inventory_update", payload: { facility: foundFacility, item: foundItem, delta: delta } });
                    responseText = res.success ? `🤖 *Semantic Parse Success:*\nUpdated ${foundItem} at ${foundFacility} by ${delta}.\nSTV: ${res.stv}` : `Error: ${res.message}`;
                } else {
                    responseText = "I couldn't parse that automatically. Please use /stock or type /help.";
                }
            }
        } catch (err) {
            console.error("Error processing input:", err);
            responseText = "An error occurred while processing your request.";
        }

        await this.write({ type: "sendMessage", payload: { chatId, text: responseText } });
    }
}

module.exports = TelegramAdapter;
