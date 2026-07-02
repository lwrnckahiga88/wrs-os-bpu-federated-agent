# WRS-OS Federated Agent (BPU-T1 Nurse v4.3 & Studio OS Enhanced)

This is the offline-capable, federated Telegram bot agent for the World Runtime Semantic Operating System (WRS-OS). It integrates the BPU-T1 Nurse v4.3 clinical logic, Studio OS financial platform, and Paediatric Protocols.

## Features

*   **Federated Sync:** Peer-to-peer state synchronization across nodes.
*   **Offline Capability:** Local persistence of `worldState.json`.
*   **Studio OS Integration:** Financial transactions, Wallet+ balances, and Governance voting.
*   **BPU-T1 Nurse v4.3:** Patient vitals, partograph tracking, Lab AI stack, and Agent Admin.
*   **State-Space Discovery (SSD):** Advanced analysis of patient conditions.
*   **Paediatric Protocols:** Instant access to ETAT, malaria, pneumonia, and dosage guidelines based on the Basic Paediatric Protocol (5th Edition).
*   **USSD Gateway:** Support for low-connectivity remote access.

## Setup

1.  `npm install`
2.  `export TELEGRAM_BOT_TOKEN="your_token"`
3.  (Optional) `export PEER_URLS="https://other-node.com"`
4.  `./start-agent.sh`

## Telegram Commands

### 💳 Studio Domains
*   `/balance [id]` - Check Wallet+ balance and Zemstvos.
*   `/pay [id] [amt] [desc]` - Process a payment.
*   `/vote [propId] [userId] [yes/no]` - Cast a governance vote.
*   `/buy [item] [qty] [userId]` - Purchase items from the marketplace.

### 👩‍⚕️ Nurse Domain (BPU v4.3)
*   `/patient [id]` - Patient summary.
*   `/partograph [id] [dil] [des] [con] [hrs]` - Update labor progress.
*   `/ssd [id]` - State-Space Discovery.

### 🧪 Lab AI & 🛡️ Agent Admin
*   `/sample [patientId] [type] [tests]` - Insert lab sample.
*   `/search [query]` - Semantic search samples.
*   `/deploy [name] [manifest]` - Deploy clinical agent.
*   `/agents` - List active agents.

### 👶 Paediatric Protocols & 📖 Guidelines
*   `/paed [protocol_name]` - Get paediatric protocol (e.g., `etat`, `malaria`, `pneumonia`, `diazepam`).
*   `/who` - View WHO Partograph guidelines.
