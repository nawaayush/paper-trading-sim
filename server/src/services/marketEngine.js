import { v4 as uuidv4 } from 'uuid'

const INDIAN_STOCKS = [
  { symbol: 'RELIANCE.NS', name: 'Reliance Industries', sector: 'Oil & Gas', basePrice: 2450 },
  { symbol: 'TCS.NS', name: 'Tata Consultancy Services', sector: 'IT Services', basePrice: 3850 },
  { symbol: 'INFY.NS', name: 'Infosys', sector: 'IT Services', basePrice: 1520 },
  { symbol: 'HDFCBANK.NS', name: 'HDFC Bank', sector: 'Banking', basePrice: 1680 },
  { symbol: 'TATAMOTORS.NS', name: 'Tata Motors', sector: 'Automotive', basePrice: 980 },
  { symbol: 'ITC.NS', name: 'ITC Limited', sector: 'FMCG', basePrice: 445 },
  { symbol: 'ICICIBANK.NS', name: 'ICICI Bank', sector: 'Banking', basePrice: 1120 },
  { symbol: 'SBIN.NS', name: 'State Bank of India', sector: 'Banking', basePrice: 780 },
  { symbol: 'BHARTIARTL.NS', name: 'Bharti Airtel', sector: 'Telecom', basePrice: 1450 },
  { symbol: 'HINDUNILVR.NS', name: 'Hindustan Unilever', sector: 'FMCG', basePrice: 2680 },
]

let prices = {}
let history = {}

function initPrices() {
  INDIAN_STOCKS.forEach(stock => {
    prices[stock.symbol] = {
      ...stock,
      price: stock.basePrice,
      change: 0,
      changePercent: 0,
      high: stock.basePrice * 1.02,
      low: stock.basePrice * 0.98,
      volume: Math.floor(Math.random() * 1000000) + 500000,
      lastUpdated: new Date().toISOString(),
    }
    history[stock.symbol] = generateHistory(stock.basePrice, 100)
  })
}

function generateHistory(basePrice, points) {
  const result = []
  let price = basePrice
  const now = new Date()
  for (let i = points - 1; i >= 0; i--) {
    const time = new Date(now.getTime() - i * 5 * 60 * 1000)
    const drift = (basePrice - price) * 0.001
    const shock = (Math.random() - 0.5) * 0.02 * price
    price = Math.max(price + drift + shock, basePrice * 0.5)
    const open = price * (1 + (Math.random() - 0.5) * 0.005)
    const close = price * (1 + (Math.random() - 0.5) * 0.005)
    const high = Math.max(open, close) * (1 + Math.random() * 0.01)
    const low = Math.min(open, close) * (1 - Math.random() * 0.01)
    result.push({
      time: time.toISOString(),
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      volume: Math.floor(Math.random() * 500000) + 100000,
    })
  }
  return result
}

function tickPrices() {
  INDIAN_STOCKS.forEach(stock => {
    const current = prices[stock.symbol]
    const reversion = (stock.basePrice - current.price) * 0.01
    const randomWalk = (Math.random() - 0.5) * 0.006 * current.price
    const newPrice = Math.max(Math.min(current.price + reversion + randomWalk, stock.basePrice * 1.1), stock.basePrice * 0.9)
    const change = newPrice - stock.basePrice
    prices[stock.symbol] = {
      ...current,
      price: Number(newPrice.toFixed(2)),
      change: Number(change.toFixed(2)),
      changePercent: Number(((change / stock.basePrice) * 100).toFixed(2)),
      high: Math.max(current.high, newPrice),
      low: Math.min(current.low, newPrice),
      volume: current.volume + Math.floor(Math.random() * 10000) + 1000,
      lastUpdated: new Date().toISOString(),
    }
  })
}

initPrices()
setInterval(tickPrices, 4000)

export const marketEngine = {
  getAllStocks: () => Object.values(prices),
  getStock: (symbol) => prices[symbol],
  getHistory: (symbol, timeframe) => {
    if (!prices[symbol]) return null
    const base = history[symbol] || []
    const points = { '1D': 78, '1W': 35, '1M': 30, '1Y': 52 }[timeframe] || 100
    return base.slice(-points)
  },
  search: (query) => {
    const q = query.toUpperCase()
    return Object.values(prices).filter(s =>
      s.symbol.includes(q) || s.name.toUpperCase().includes(q)
    )
  },
  resetPrices: () => initPrices(),
}
export default marketEngine