/*
 * Core logic extracted from pasted_content.txt (BPU-T1 Nurse v4.3 - World Runtime OS Federation Prototype)
 * This includes mathematical models for latency, CRDT-style merge, and adapter contract simulation.
 */

// =============== MATHEMATICAL MODELS ===============
let lambda = 0.8; // arrival rate (requests/sec)
let mu = 2.5;     // service rate
function mm1Latency() {
    const rho = lambda / mu;
    const W = 1 / (mu - lambda); // avg response time
    return { rho: rho.toFixed(2), W: (W*1000).toFixed(0) + 'ms' };
}

// CRDT-style merge (Last-Writer-Wins + Vector Clock sim)
// This will be integrated into the WRSOSKernel's merge logic
let simulatedWorldState = { stock: { oxytocin: { value: 87, ts: Date.now() } }, patients: [] };
function mergeState(currentLocalState, remoteState) {
    // Simple LWW merge for top-level keys
    const newState = { ...currentLocalState };
    Object.keys(remoteState).forEach(key => {
        if (key === 'stock' && remoteState.stock && remoteState.stock.oxytocin) {
            if (!newState.stock || !newState.stock.oxytocin || remoteState.stock.oxytocin.ts > (newState.stock.oxytocin.ts || 0)) {
                newState.stock = { ...newState.stock, oxytocin: remoteState.stock.oxytocin };
            }
        } else if (remoteState[key] && remoteState[key].ts > (newState[key]?.ts || 0)) {
            newState[key] = remoteState[key];
        }
    });
    return newState;
}

// Simulated Adapter Contract (connect/read/write/health)
// This provides a reference for how adapters should interact with the kernel
const simulatedAdapter = {
    connect: async () => { console.log("Simulated connect() -> Registered with Kernel"); return { status: "ok", federation: "active" }; },
    read: async () => {
        const start = Date.now();
        await new Promise(r => setTimeout(r, 150 + Math.random()*200));
        const latency = Date.now() - start;
        console.log(`Simulated read() -> Federated state pulled (${latency}ms)`);
        return simulatedWorldState;
    },
    write: async (actions) => {
        const start = Date.now();
        await new Promise(r => setTimeout(r, 300 + Math.random()*400));
        actions.forEach(a => {
            if (a.type === 'restock') {
                simulatedWorldState.stock.oxytocin.value += a.qty || 200;
                simulatedWorldState.stock.oxytocin.ts = Date.now();
            }
        });
        console.log(`Simulated write() executed & federated (${Date.now()-start}ms)`);
        return { success: true };
    },
    health: async () => { return { uptime: "99.7%", latency: "nominal" }; }
};

// Export relevant parts for integration
module.exports = {
    mm1Latency,
    mergeState,
    simulatedAdapter,
    simulatedWorldState // For initial state reference
};
