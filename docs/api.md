# API Reference

The backend server (`server.js`) provides a RESTful API for the front‑end. All endpoints expect JSON payloads and return JSON responses.

## Base URL

```
http://localhost:5000/api
```

## Endpoints

### `POST /register`

Register a new voter (admin must approve).

**Request Body**

```json
{
  "address": "0x...",
  "name": "John Doe"
}
```

**Response**

```json
{ "status": "pending", "message": "Registration request submitted" }
```

### `POST /approveVoter`

Admin approves a pending voter.

**Request Body**

```json
{ "address": "0x..." }
```

**Response**

```json
{ "status": "approved", "message": "Voter approved" }
```

### `GET /candidates`

Retrieve the list of all candidates.

**Response**

```json
[
  { "id": 1, "name": "Alice", "party": "Party A", "imageUrl": "http://.../alice.png", "voteCount": 10 },
  { "id": 2, "name": "Bob", "party": "Party B", "imageUrl": "http://.../bob.png", "voteCount": 7 }
]
```

### `POST /vote`

Cast a vote for a candidate.

**Request Body**

```json
{ "voterAddress": "0x...", "candidateId": 1 }
```

**Response**

```json
{ "status": "success", "message": "Vote recorded" }
```

### `GET /results`

Get current vote tallies for all candidates.

**Response**

```json
[ { "candidateId": 1, "voteCount": 10 }, { "candidateId": 2, "voteCount": 7 } ]
```

All endpoints return appropriate HTTP status codes (`200` for success, `400` for bad request, `401` for unauthorized). The server uses `express.json()` middleware and interacts with the smart contracts via `web3.js`.
