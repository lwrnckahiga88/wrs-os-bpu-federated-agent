#!/bin/bash

# Ensure script stops on first error
set -e

echo "🌍 WRS-OS Offline Agent Activation Script"
echo "======================================"

# Check for TELEGRAM_BOT_TOKEN
if [ -z "$TELEGRAM_BOT_TOKEN" ]; then
    echo "Error: TELEGRAM_BOT_TOKEN environment variable is not set."
    echo "Please run: export TELEGRAM_BOT_TOKEN=\'your_token_here\'"
    exit 1
fi

# 1. Start the WRS-OS Agent in the background
echo "[1/2] Starting WRS-OS Agent..."
node app.js > agent.log 2>&1 &
AGENT_PID=$!
echo "Agent running (PID: $AGENT_PID)"

# 2. Expose local server using ngrok (assumes ngrok is installed and authenticated if needed)
echo "[2/2] Exposing agent via ngrok..."
# Kill any existing ngrok instances
killall ngrok 2>/dev/null || true
ngrok http 3000 > /dev/null 2>&1 &
NGROK_PID=$!

# Wait for ngrok to initialize and get the public URL
sleep 5 # Increased sleep time for ngrok to stabilize
NGROK_URL=$(curl -s http://localhost:4040/api/tunnels | grep -o \'"public_url":"[^"]*\' | cut -d\'"\' -f4 | head -n1)

if [ -z "$NGROK_URL" ]; then
    echo "Error: Failed to get ngrok URL. Is ngrok installed and working?"
    kill $AGENT_PID
    exit 1
fi

echo "Public Webhook URL: $NGROK_URL"

# 3. Register the Telegram webhook
echo "[3/3] Registering Telegram webhook..."
WEBHOOK_RESPONSE=$(curl -s -X POST "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook" -d "url=${NGROK_URL}/webhook")

echo "Webhook Registration Response: $WEBHOOK_RESPONSE"

echo "======================================"
echo "✅ WRS-OS Offline Agent is now ACTIVE!"
echo "You can now message your bot on Telegram."
echo "To stop the agent, press Ctrl+C."

# Keep script running to keep background processes alive, wait for Ctrl+C
trap "echo \'Shutting down WRS-OS Agent...\'; kill $AGENT_PID $NGROK_PID; exit 0" INT TERM
wait
