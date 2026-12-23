# Paper Trading Simulator

A complete Personal Finance & Paper Trading Simulator web application.

## Tech Stack

**Frontend:** React (Vite), Tailwind CSS, Framer Motion, react-router-dom, lucide-react, react-hot-toast, recharts, lightweight-charts
**Backend:** Node.js, Express, cors, uuid, better-sqlite3, yahoo-finance2 (optional)

## Setup

### Prerequisites
- Node.js 18+ 
- npm 9+

### Installation

```bash
# Server
cd server
npm install
npm run db:init
npm run dev

# Client (new terminal)
cd client
npm install
npm run dev
```

### Running
- Server: http://localhost:3001
- Client: http://localhost:5173

## Features
- Virtual Wallet with ₹1,00,000 starting cash
- Live market simulation with Indian stocks
- Order execution (Market & Limit orders)
- Portfolio management with P&L tracking
- Personal finance tracker
- Ambient lounge music (Web Audio API)
- Dark/Light theme with accent colors
- Keyboard shortcuts

## Deployment

### Client (Vercel)
```bash
cd client
vercel --prod
```

### Server (Render)
1. Push to GitHub
2. Create Web Service on Render
3. Set build command: `npm install`
4. Set start command: `npm start`
5. Set DB_PATH env var for persistent storage

## Why No Bugs

### Atomic SQLite Transactions
Every BUY, SELL, and Stop-Loss execution uses `db.transaction()` to ensure balance and share quantities never drift or race. All related updates (cash, holdings, orders, trades) happen atomically.

### Web Audio Lifecycle
The audio engine properly unlocks on first user gesture (required by browsers), suspends when not in use, and cleans up all oscillators, gains, and filters on unmount. No memory leaks or 404s since everything is synthesized.

### Theme Persistence
Theme, accent, and density preferences are persisted to localStorage and applied via CSS variables on the document root. System preference is respected with automatic updates.

## License
MIT