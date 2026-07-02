# WRS-OS Agent Integration Guide

This guide details how the BPU-T1 Nurse Federated Agent integrates with other components of the World Runtime Semantic Operating System (WRS-OS) ecosystem. It covers communication protocols, state management, and the implementation of new adapters.

## 1. System Architecture Overview

The WRS-OS Agent is a modular node designed to manage and synchronize a localized segment of the global "World State." It consists of a **Federated Kernel** that acts as the source of truth for its domain and a set of **Adapters** that interface with external systems.

### Core Components

| Component | Responsibility |
| :--- | :--- |
| **WRS-OS Kernel** | Manages the `worldState.json`, processes state transitions, and calculates State Transition Value (STV). |
| **Federation Manager** | Handles peer-to-peer synchronization via the `/federate` endpoint using a simple event-based merge strategy. |
| **BPU Module** | Implements the Biological Processing Unit simulation logic (e.g., patient vitals, partograph tracking). |
| **SSD Engine** | Performs State-Space Discovery by analyzing current states and predicting potential future transitions. |
| **Adapters** | Standardized interfaces (e.g., Telegram, EHR, Pharmacy) that translate external inputs into WRS-OS state actions. |

## 2. Integration with Other WRS-OS Nodes (Federation)

Federation allows multiple agents to operate as a single distributed system. This is critical for maintaining consistency between a local (offline-capable) node and a cloud-based node.

### The Sync Protocol

When a local state transition occurs (e.g., a stock update or a partograph entry), the node follows this workflow:

1.  **Local Commit:** The action is applied to the local `worldState.json`.
2.  **STV Event Generation:** An event object is created, including the action payload and the calculated STV.
3.  **Broadcast:** The Federation Manager iterates through the `PEER_URLS` and sends a POST request to each peer's `/federate` endpoint.
4.  **Remote Commit:** The peer receives the event, applies it to its own state, and marks it as `isRemote` to prevent infinite broadcast loops.

### Conflict Resolution

The current implementation uses a **Last-Writer-Wins (LWW)** strategy based on timestamps. In more complex scenarios, the architecture is designed to support **Conflict-free Replicated Data Types (CRDTs)** for eventual consistency.

## 3. Integrating External Systems (Adapters)

Adapters are the primary way to connect the WRS-OS Agent to the real world (or other digital systems). Every adapter must implement the following contract:

-   `connect(kernel)`: Initializes the link between the adapter and the kernel.
-   `read(query)`: Retrieves specific data from the kernel state.
-   `write(action)`: Submits a state transition request to the kernel.
-   `health()`: Returns the operational status of the external connection.

### Example: Integrating a Pharmacy System

To integrate a new component like a Pharmacy Management System:

1.  **Create `pharmacyAdapter.js`**: Implement the adapter contract to talk to the Pharmacy's API.
2.  **Define Mappings**: Map Pharmacy stock levels to `world.drug_stock` in the kernel.
3.  **Register in `app.js`**:
    ```javascript
    const PharmacyAdapter = require("./pharmacyAdapter");
    const pharmaAdapter = new PharmacyAdapter(PHARMA_API_KEY);
    kernel.registerAdapter(pharmaAdapter);
    ```

## 4. State-Space Discovery (SSD) Integration

SSD is an active intelligence layer that sits on top of the Kernel. It doesn't just store data; it discovers the "space" of possible outcomes.

-   **Discovery Trigger:** Can be manual (via `/ssd` command) or automatic (triggered by a high-STV state transition).
-   **Output:** Generates a report on potential next states, risk factors, and recommended interventions.
-   **Actionable Intelligence:** SSD outputs can be routed back through adapters (e.g., sending an alert to a nurse via the Telegram adapter).

## 5. Security and Safety Gates

All `write()` operations originating from an adapter must pass through the **Safety Gate** in the Kernel:

1.  **Allowlist Check:** Ensures the action type is permitted for that adapter.
2.  **Validation:** Checks the payload for sanity (e.g., no negative dilation in a partograph).
3.  **Human-in-the-Loop:** For critical actions (like a patient transfer), the kernel can queue the action for manual approval before it is committed and federated.

---

## References

1.  **WRS-OS Federated Architecture Documentation** - Internal technical specification.
2.  **BPU-T1 Nurse v4.3 Simulation Logic** - Biological state-space parameters.
3.  **WRS-OS Beta Whitepaper** - Theoretical foundation for STV and SSD.
