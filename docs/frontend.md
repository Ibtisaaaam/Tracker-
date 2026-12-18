# Front‑End Guide

The front‑end is a React application located in the `src/` directory. It uses functional components with hooks and communicates with the backend via `fetch`/`axios`.

## Project Structure

```
src/
├─ components/          # Reusable UI components (e.g., VoterRegistration.jsx, AdminPanel.jsx)
├─ pages/               # Page‑level components (e.g., Home.jsx, Results.jsx)
├─ services/            # API wrappers (web3Service.js, apiService.js)
├─ App.js               # Root component with routing (react‑router‑dom)
├─ index.js             # Entry point
└─ styles/              # Global CSS files
```

## Key Components

- **VoterRegistration.jsx** – Handles voter registration flow and displays status messages.
- **AdminPanel.jsx** – Allows the admin to approve voters and add candidates.
- **CandidateList.jsx** – Shows all candidates with their party, image, and vote count.
- **VoteButton.jsx** – Submits a vote to the backend.

## State Management

The app uses React’s built‑in `useState` and `useEffect` hooks. Global state (e.g., current user address, list of candidates) is stored in a simple context (`AppContext`) for easy access across components.

## Communication with Backend

All API calls are defined in `src/services/apiService.js`:

```javascript
import axios from "axios";
const API_BASE = "http://localhost:5000/api";

export const registerVoter = (address, name) =>
  axios.post(`${API_BASE}/register`, { address, name });

export const approveVoter = (address) =>
  axios.post(`${API_BASE}/approveVoter`, { address });

export const getCandidates = () =>
  axios.get(`${API_BASE}/candidates`);

export const vote = (voterAddress, candidateId) =>
  axios.post(`${API_BASE}/vote`, { voterAddress, candidateId });
```

## Styling

The project uses vanilla CSS with a custom design system defined in `src/index.css`. Styles are scoped to components using CSS modules where appropriate.

## Running the Front‑End

```bash
npm run dev   # Starts the React dev server on http://localhost:3000
```

The front‑end automatically reloads on code changes.

## Extending the UI

To add a new page, create a component in `src/pages/`, add a route in `App.js`, and import any required styles.
