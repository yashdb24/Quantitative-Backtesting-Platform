# QuantWeb: Quantitative Backtesting Platform

QuantWeb is a full-stack algorithmic trading platform that enables users to write, test, and analyze custom trading strategies against historical market data. 

Built with a **Node.js/Express backend**, a sandboxed JavaScript execution engine, and a **React/TypeScript frontend**, it provides a safe, rigorous environment for backtesting with a robust set of risk management tools.

---

## 🚀 Features

- **Sandboxed Strategy Execution:** Write custom trading logic in JavaScript. Code is executed safely on the backend using the Node.js `vm` module.
- **Bitmask Risk Engine:** Six fully integrated exit modes:
  - Stop Loss
  - Take Profit
  - Trailing Stop Loss
  - Trailing Take Profit (Dynamic Exit)
  - ATR-Based Stop Loss
  - ATR-Based Take Profit
- **Accurate Market Data:** Integrates with `yahoo-finance2`. Automatically aligns US 10Y Treasury (TNX) yield data with stock trading days to calculate accurate Sharpe Ratios.
- **Custom CSV Uploads:** Don't want to use Yahoo Finance? Upload your own OHLCV data via a streamlined CSV pipeline (`multer` + `csv-parse`).
- **Comprehensive Output Metrics:** Returns 12 performance metrics per backtest run, including: Gross/Net P&L, Max/Avg Drawdown, Max/Avg Dip, Sharpe Ratio, and Holding Periods.
- **Multi-Ticker Normalization:** Visually compare the normalized percentage returns of multiple tickers on a single interactive chart.
- **Strategy Library:** Save your strategies globally or privately for future use.

## 🛠️ Tech Stack

### Frontend (Client-Side)
* **Framework:** React 18, Vite
* **Language:** TypeScript
* **Styling:** Tailwind CSS v4, Radix UI Primitives
* **Charts & Data:** Recharts

### Backend (Server-Side)
* **Framework:** Express.js, Node.js
* **Language:** TypeScript
* **Database & ORM:** PostgreSQL, Prisma ORM
* **Authentication:** JWT (JSON Web Tokens)
* **Strategy Execution:** Node.js `vm` module
* **Market Data:** `yahoo-finance2`

## 🚦 Getting Started

### Prerequisites
- Node.js (v18+)
- PostgreSQL (Ensure it is running locally)

### 1. Database Setup
Create a `.env` file in the `server/` directory and add your PostgreSQL connection string and a JWT secret:
```env
DATABASE_URL="postgresql://username:password@localhost:5432/quantweb?schema=public"
JWT_SECRET="your_super_secret_key"
```

### 2. Backend Setup
```bash
cd server
npm install
npx prisma db push
npx ts-node src/seed.ts  # Optional: Seed initial strategies
npm run dev
```
The server will start on `http://localhost:5000`.

### 3. Frontend Setup
```bash
cd client
npm install
npm run dev
```
The client will start on `http://localhost:5173`.

---

## 📈 Writing a Strategy

Strategies must define a `hello(data)` function that returns the data array with a `signals` property appended to each day: `1` (Buy), `-1` (Sell), or `0` (Hold).

**Example: Simple Moving Average (SMA) Crossover**
```javascript
function hello(data) {
  const shortWindow = 20;
  const longWindow = 50;
  
  for (let i = 0; i < data.length; i++) {
    let shortSum = 0, longSum = 0;
    for (let j = Math.max(0, i - shortWindow + 1); j <= i; j++) shortSum += data[j].close;
    for (let j = Math.max(0, i - longWindow + 1); j <= i; j++) longSum += data[j].close;
    
    const shortSMA = shortSum / Math.min(i + 1, shortWindow);
    const longSMA = longSum / Math.min(i + 1, longWindow);
    
    if (i < longWindow - 1) {
      data[i].signals = 0;
    } else if (shortSMA > longSMA) {
      data[i].signals = 1;  // Buy
    } else if (shortSMA < longSMA) {
      data[i].signals = -1; // Sell
    } else {
      data[i].signals = 0;
    }
  }
  return data;
}
```

## 📝 License
MIT License
