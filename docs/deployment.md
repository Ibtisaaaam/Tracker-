# Deployment Guide

This guide explains how to deploy the **Decentralized Voting Truffle** application to a production environment.

## 1. Deploy Smart Contracts

1. **Configure network** – Edit `truffle-config.js` to include the target network (e.g., Ropsten, Goerli, or Mainnet) with the appropriate provider URL and account private key.

   ```javascript
   const HDWalletProvider = require('@truffle/hdwallet-provider');
   const infuraKey = process.env.INFURA_PROJECT_ID;
   const privateKey = process.env.PRIVATE_KEY;

   module.exports = {
     networks: {
       goerli: {
         provider: () => new HDWalletProvider(privateKey, `https://goerli.infura.io/v3/${infuraKey}`),
         network_id: 5,
         gas: 6000000,
         confirmations: 2,
         timeoutBlocks: 200,
         skipDryRun: true
       }
     },
     // ...
   };
   ```

2. **Deploy**

   ```bash
   truffle migrate --network goerli
   ```

   The migration script (`migrations/2_deploy_contracts.js`) will deploy `Voting.sol`. Note the contract address printed after deployment.

## 2. Backend Configuration

1. **Update environment variables** – In `.env`, set the following for the production backend:

   ```dotenv
   CONTRACT_ADDRESS=0xYourDeployedContractAddress
   PROVIDER_URL=https://goerli.infura.io/v3/yourInfuraId
   PRIVATE_KEY=yourWalletPrivateKey
   PORT=5000
   ```

2. **Install production dependencies**

   ```bash
   npm ci --only=production
   ```

3. **Start the server** (use a process manager like PM2 or Docker)

   ```bash
   pm2 start server.js --name voting-backend
   ```

   or with Docker:

   ```dockerfile
   FROM node:18-alpine
   WORKDIR /app
   COPY package*.json ./
   RUN npm ci --only=production
   COPY . .
   CMD ["node", "server.js"]
   ```

   Build and run the container.

## 3. Front‑End Production Build

1. **Set the API base URL** – In `src/config.js` (or an environment file), point `API_BASE` to the production backend URL, e.g., `https://api.yourdomain.com/api`.
2. **Build the React app**

   ```bash
   npm run build
   ```

   This creates a `build/` folder with static assets.
3. **Serve the static files** – You can serve them with a simple static server (e.g., `serve -s build`) or integrate them into the Express backend:

   ```javascript
   const express = require('express');
   const path = require('path');
   const app = express();
   // ... API routes
   app.use(express.static(path.join(__dirname, 'build')));
   app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'build', 'index.html')));
   ```

## 4. Verify Deployment

- Ensure the contract address in the backend matches the deployed address.
- Open the front‑end URL and verify that the UI can fetch candidates, register voters, and cast votes.
- Check transaction receipts on Etherscan for the chosen network.

## 5. Security & Maintenance

- Rotate the private key used for contract deployment periodically.
- Enable HTTPS on the backend API.
- Monitor gas usage and adjust gas limits as needed.
- Keep dependencies up‑to‑date (`npm audit` and `npm update`).
