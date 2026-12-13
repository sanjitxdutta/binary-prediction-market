# Binary Prediction Market API

A peer-to-peer **Binary Prediction Market** backend built with **Node.js, Express, MongoDB, and Mongoose**. Users can fund their wallets, create YES/NO markets with an initial wager, bet against open markets, and receive proportional payouts when an admin resolves the outcome.

## Why I Built This

Most backend practice projects stop at basic CRUD. A prediction market is a great way to work through real **financial backend problems**:

* **Ledger accuracy:** Every balance change (deposits, wagers, bets, payouts) is recorded in a `WalletEvent` history so balances can always be audited.
* **Proportional payouts:** Winners split the matched pool based on their share of the winning side—no hardcoded `2x` multipliers.
* **Rounding safety:** Doing money math in JavaScript floats can easily create or lose paise. Handling payouts in integer paise keeps the total exact.
* **Preventing double payouts:** Locking market resolution atomically ensures duplicate admin requests can't credit winners twice.

## How It Works

1. **Sign up & fund wallet:** Users create an account, log in for a JWT, and add funds via `/onramp`.
2. **Create a market:** A user picks `yes` or `no`, sets an expiry date, and stakes an `initialWager` (deducted immediately).
3. **Place opposing bets:** Other users bet on the opposite side until `totalBetsAmount` matches `initialWager`. Once matched, the market automatically closes (`isClosed: true`).
4. **Resolve & pay out:** An admin resolves a closed market as `yes` or `no`.
   * **Total Pool:** `initialWager + totalBetsAmount`
   * **Creator wins:** The creator takes the entire pool.
   * **Opposing bettors win:** Multiple bets from the same user are combined, and the pool is split proportionally:

$$\text{Individual Payout} = \frac{\text{User Winning Stake}}{\text{Total Winning Stake}} \times \text{Total Pool}$$

## Tech Stack

* **Node.js** & **Express** — API server and routing
* **MongoDB** & **Mongoose** — Database and schemas
* **Zod** — Request body validation
* **JWT** & **bcrypt** — Authentication and password hashing

## System Architecture

### High-Level Component Diagram

```mermaid
flowchart TB
    Client["Client / Hoppscotch / Frontend"]
    App["Express Application"]
    Middleware["Global Middleware<br/>CORS · JSON Parsing"]
    Router["API Router /api/v1"]
    Auth["Auth & Admin Middleware<br/>JWT Bearer · x-admin-secret"]
    Validation["Zod Validation Middleware"]
    Controllers["Domain Controllers<br/>Auth · Wallet · Market · Bet"]
    DB[("MongoDB")]

    Client --> App
    App --> Middleware
    Middleware --> Router
    Router --> Auth
    Auth --> Validation
    Validation --> Controllers
    Controllers <--> DB
```

### Request Lifecycle

```mermaid
flowchart TD
    A["HTTP Request"] --> B["CORS / JSON Parsing"]
    B --> C["API Router (/api/v1)"]
    C --> D["Auth / Admin Middleware<br/>(protected routes)"]
    D --> E["Validate Request Body<br/>(Zod)"]
    E --> F["Controller"]
    F --> G["Business Logic &<br/>Proportional Payout Math"]
    G --> H["Mongoose Models / MongoDB"]
    H --> I["JSON Response"]

    D -. unauthenticated or forbidden .-> X["Error Response<br/>(401 / 403)"]
    E -. invalid payload .-> Y["Validation Error<br/>(400)"]
    G -. rule violation .-> Z["Client / Conflict Error<br/>(400 / 404 / 409)"]
    H -. failure .-> W["Server Error<br/>(500)"]

    X --> I
    Y --> I
    Z --> I
    W --> I
```

## Database Schema & Relationships

```mermaid
erDiagram
    USER ||--o{ MARKET : creates
    USER ||--o{ BET : places
    USER ||--o{ WALLET_EVENT : records
    MARKET ||--o{ BET : receives
    MARKET |o--o{ WALLET_EVENT : referenced_by

    USER {
        ObjectId _id PK
        String username UK
        String password
        Number balance
    }

    MARKET {
        ObjectId _id PK
        ObjectId creatorId FK
        String title
        Number initialWager
        String bet
        Number totalBetsAmount
        Boolean isClosed
        String resolution
        Date expiry
        Date resolvedAt
    }

    BET {
        ObjectId _id PK
        ObjectId userId FK
        ObjectId marketId FK
        String position
        Number betAmount
    }

    WALLET_EVENT {
        ObjectId _id PK
        ObjectId userId FK
        String transtype
        Number amount
        Mixed externalId
    }
```

## Folder Structure

```text
binary-prediction-market/
├── .env.example
├── package.json
└── src/
    ├── app.js                     # Express setup and /api/v1 mounting
    ├── server.js                  # DB connection and server startup
    ├── config/
    │   └── db.js                  # MongoDB connection
    ├── controllers/
    │   ├── auth.controller.js     # Signup & signin
    │   ├── wallet.controller.js   # Onramp & transaction history
    │   ├── market.controller.js   # Create, list, & resolve markets
    │   └── bet.controller.js      # Place bets & auto-close markets
    ├── middlewares/
    │   ├── auth.middleware.js     # JWT Bearer check
    │   ├── admin.middleware.js    # x-admin-secret header check
    │   └── validate.middleware.js # Zod validation wrapper
    ├── models/
    │   ├── User.js
    │   ├── Market.js
    │   ├── Bet.js
    │   └── WalletEvent.js
    ├── routes/v1/
    │   ├── index.js               # Combines v1 routes + /health
    │   ├── auth.routes.js
    │   ├── wallet.routes.js
    │   ├── market.routes.js
    │   └── bet.routes.js
    └── validators/
        ├── auth.validator.js
        ├── wallet.validator.js
        ├── market.validator.js
        └── bet.validator.js
```

## Key Design Decisions

* **Integer-paise rounding:** Payouts are converted to paise ($\times 100$) and leftover paise are distributed using the largest-remainder method, so the sum of payouts always equals the exact pool.
* **Atomic resolution lock:** `resolveMarket` claims the market with `Market.findOneAndUpdate({ _id, isClosed: true, resolution: null }, ...)` before crediting wallets. Concurrent duplicate requests get a `409 Conflict` instead of double-paying.
* **Pre-flight checks & bet aggregation:** All winning bets are grouped per user and verified against the `User` collection before any money moves. Each winner gets one balance update and one `payout` event.
* **Simple admin guard:** Resolution uses an `x-admin-secret` header instead of a full role-based system to keep the MVP focused.

## API Endpoints

**Base URL:** `http://localhost:5000/api/v1`

### Health Check

#### `GET /health`
Response (`200`):
```json
{
  "success": true,
  "message": "Binary Prediction Market API is running",
  "version": "v1"
}
```

### Auth

#### `POST /signup`
Request:
```json
{
  "username": "alice",
  "password": "password123"
}
```
Response (`200`):
```json
{
  "success": true,
  "id": "65f1a2b3c4d5e6f7a8b9c0d1"
}
```

#### `POST /signin`
Request:
```json
{
  "username": "alice",
  "password": "password123"
}
```
Response (`200`):
```json
{
  "success": true,
  "token": "<jwt_token>"
}
```

### Wallet
*Header required:* `Authorization: Bearer <jwt_token>`

#### `POST /onramp`
Request:
```json
{
  "amount": 1000
}
```
Response (`200`):
```json
{
  "success": true,
  "message": "Wallet credited successfully",
  "balance": 1000
}
```

#### `GET /transaction`
Response (`200`):
```json
{
  "success": true,
  "count": 1,
  "transactions": [
    {
      "_id": "65f1a2b3c4d5e6f7a8b9c0d2",
      "userId": "65f1a2b3c4d5e6f7a8b9c0d1",
      "transtype": "onramp",
      "amount": 1000,
      "externalId": null,
      "createdAt": "2026-01-01T10:00:00.000Z"
    }
  ]
}
```

### Markets

#### `POST /createMarket` *(Auth Required)*
Request:
```json
{
  "title": "Will BTC close above 100k?",
  "initialWager": 500,
  "bet": "yes",
  "expiry": "2026-12-31T23:59:59.000Z"
}
```
Response (`201`):
```json
{
  "success": true,
  "message": "Market created successfully",
  "market": {
    "_id": "65f1a2b3c4d5e6f7a8b9c0d3",
    "title": "Will BTC close above 100k?",
    "initialWager": 500,
    "bet": "yes",
    "creatorId": "65f1a2b3c4d5e6f7a8b9c0d1",
    "totalBetsAmount": 0,
    "isClosed": false,
    "resolution": null
  },
  "balance": 500
}
```

#### `GET /markets`
Response (`200`):
```json
{
  "success": true,
  "count": 1,
  "markets": [
    {
      "_id": "65f1a2b3c4d5e6f7a8b9c0d3",
      "title": "Will BTC close above 100k?",
      "initialWager": 500,
      "bet": "yes",
      "totalBetsAmount": 500,
      "isClosed": true,
      "resolution": null
    }
  ]
}
```

#### `POST /:marketId/resolve` *(Admin Only — Header: `x-admin-secret: <ADMIN_SECRET>`)*
Request:
```json
{
  "resolution": "no"
}
```
Response (`200`):
```json
{
  "success": true,
  "message": "Market resolved successfully",
  "market": {
    "_id": "65f1a2b3c4d5e6f7a8b9c0d3",
    "resolution": "no",
    "resolvedAt": "2026-01-02T12:00:00.000Z"
  },
  "totalDistributablePool": 1000,
  "payouts": [
    {
      "userId": "65f1a2b3c4d5e6f7a8b9c0d4",
      "betAmount": 250,
      "payout": 500
    },
    {
      "userId": "65f1a2b3c4d5e6f7a8b9c0d5",
      "betAmount": 250,
      "payout": 500
    }
  ]
}
```

### Betting

#### `POST /placeBet` *(Auth Required)*
Request:
```json
{
  "marketId": "65f1a2b3c4d5e6f7a8b9c0d3",
  "betAmount": 250
}
```
Response (`201`):
```json
{
  "success": true,
  "message": "Bet placed successfully",
  "position": "no",
  "betAmount": 250,
  "remainingPool": 250,
  "isClosed": false,
  "balance": 750
}
```

## Getting Started

1. **Install dependencies**
   ```bash
   git clone https://github.com/sanjitxdutta/binary-prediction-market
   cd binary-prediction-market
   npm install
   ```

2. **Set up `.env`**
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/binary-prediction-market
   JWT_SECRET=your_jwt_secret
   ADMIN_SECRET=your_admin_secret
   ```

3. **Start the server**
   ```bash
   npm run dev
   ```

## Next Steps / Known Limitations

* **MongoDB ACID transactions:** Payouts aren't wrapped in a multi-document transaction yet. Moving to a replica set or MongoDB Atlas will allow full rollback if a crash happens mid-payout.
* **Expired unmatched markets:** Markets that expire before the opposing pool fills stay open for now. Adding a refund flow using the existing `refund` `WalletEvent` type is next on the list.