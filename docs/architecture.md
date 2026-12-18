# Architecture

```mermaid
graph TD;
    subgraph Contracts[Smart Contracts]
        Voting(Voting.sol)
        Migrations(Migrations.sol)
    end;
    subgraph Backend[Node.js Backend]
        API[Express API]
        DB[(Database)]
    end;
    subgraph Frontend[React Front‑end]
        UI[React Components]
        State[Redux Store]
    end;
    Ganache[Ganache (Local Blockchain)]
    
    UI -->|calls| API;
    API -->|interacts with| Voting;
    Voting -->|deployed on| Ganache;
    API -->|stores temporary data in| DB;
    UI -->|reads state from| State;
    State -->|updates UI| UI;
```

The system consists of three main layers:

1. **Smart Contracts** – Solidity contracts compiled and deployed with Truffle. They handle voter registration, candidate management, and vote tallying.
2. **Backend API** – A lightweight Express server (`server.js`) that provides REST endpoints for the front‑end and interacts with the contracts via `web3.js`.
3. **Front‑End** – A React application (`src/`) that presents the UI, communicates with the backend, and manages client‑side state.

All components communicate over HTTP (frontend ↔ backend) and JSON‑RPC/Web3 (backend ↔ contracts). Development uses Ganache for a local blockchain; for production you would point the contracts to an Ethereum testnet or mainnet.
