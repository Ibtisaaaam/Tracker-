# Testing Guide

This guide explains how to run unit tests, integration tests, and manual testing for the Decentralized Voting Truffle project.

## Prerequisites

- Node.js and npm installed
- Truffle installed globally (`npm install -g truffle`)
- Ganache running locally

## Unit Tests (Smart Contracts)

The Solidity contracts are tested using Truffle's built‑in testing framework with JavaScript.

```bash
# Ensure Ganache is running on the default port (8545)
truffle test
```

All tests are located in the `test/` directory. Example test file: `test/voting.test.js`.

## Front‑End Tests

The React front‑end uses **Jest** and **React Testing Library**.

```bash
npm run test
```

This runs all `*.test.js` files in the `src/` folder.

## Integration Tests

1. Start Ganache.
2. Deploy contracts:

   ```bash
   truffle migrate --reset
   ```

3. Start the backend server:

   ```bash
   node server.js
   ```

4. Start the React dev server:

   ```bash
   npm run dev
   ```

5. Use the UI to register a voter, approve the voter via the admin panel, add candidates, and cast votes. Verify that the vote counts update correctly.

## Manual Testing Checklist

- [ ] Verify voter registration flow (request → admin approval).
- [ ] Verify candidate addition (admin only).
- [ ] Verify voting restrictions (only registered, one vote per voter).
- [ ] Verify results page shows accurate tallies.
- [ ] Test error handling (e.g., voting without registration).

## Continuous Integration (CI)

You can integrate these tests into a CI pipeline (GitHub Actions, GitLab CI) by running `npm install`, `truffle test`, and `npm test`.
