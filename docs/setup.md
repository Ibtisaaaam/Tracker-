# Setup Guide

This guide walks you through setting up the **Decentralized Voting Truffle** project for development.

## Prerequisites

- **Node.js** (v18 or later) and **npm**
- **Truffle** (`npm install -g truffle`)
- **Ganache** (CLI or GUI) for a local Ethereum blockchain
- **Git** (optional, for version control)
- **Python 3** (required by some Truffle dependencies)

## Steps

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd decentralized-voting-truffle
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Start Ganache**
   - GUI: Open Ganache and click **Quickstart Ethereum**.
   - CLI: `ganache-cli -p 8545`
4. **Compile contracts**

   ```bash
   truffle compile
   ```

5. **Migrate contracts to Ganache**

   ```bash
   truffle migrate --reset
   ```

6. **Configure environment variables**
   - Copy `.env.example` to `.env` and set the required values (e.g., `PRIVATE_KEY`, `INFURA_PROJECT_ID`).
7. **Run the development server**

   ```bash
   npm run dev
   ```

   The React front‑end will be available at `http://localhost:3000` and will communicate with the local backend.

## Optional: Running Tests

```bash
npm test
```

Now you have a fully functional development environment.
