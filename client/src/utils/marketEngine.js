/**
 * Market Engine - Deterministic mock price generation
 * Provides realistic price movements without external dependencies
 */

// Seeded random for reproducibility
let seed = Date.now()

function seededRandom() {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}

function setSeed(newSeed) {
  seed = newSeed
}

/**
 * Generate mock price history for a given base price and number of points
 */
export function generateMockPriceHistory(basePrice, points = 100, volatility = 0.02) {
  const history = []
  let currentPrice = basePrice
  const now = new Date()

  for (let i = points - 1; i >= 0; i--) {
    const time = new Date(now.getTime() - i * 5 * 60 * 1000) // 5 min intervals

    // Random walk with mean reversion
    const drift = (basePrice - currentPrice) * 0.001
    const shock = (seededRandom() - 0.5) * 2 * volatility * currentPrice
    currentPrice = Math.max(currentPrice + drift + shock, basePrice * 0.5)

    const open = currentPrice * (1 + (seededRandom() - 0.5) * 0.005)
    const close = currentPrice * (1 + (seededRandom() - 0.5) * 0.005)
    const high = Math.max(open, close) * (1 + seededRandom() * 0.01)
    const low = Math.min(open, close) * (1 - seededRandom() * 0.01)
    const volume = Math.floor(seededRandom() * 500000) + 100000

    history.push({
      time: time.toISOString(),
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      volume,
    })
  }

  return history
}

/**
 * Tick price with realistic movement
 */
export function tickPrice(currentPrice, basePrice, volatility = 0.003) {
  // Mean reversion + random walk
  const reversion = (basePrice - currentPrice) * 0.01
  const randomWalk = (seededRandom() - 0.5) * 2 * volatility * currentPrice
  const newPrice = currentPrice + reversion + randomWalk

  // Clamp to reasonable bounds
  return Math.max(Math.min(newPrice, basePrice * 1.1), basePrice * 0.9)
}

/**
 * Generate intraday ticks for 1D view
 */
export function generateIntradayTicks(basePrice, date = new Date()) {
  const ticks = []
  const startHour = 9
  const startMinute = 15
  const endHour = 15
  const endMinute = 30

  let currentPrice = basePrice * (0.99 + seededRandom() * 0.02) // Gap up/down

  for (let h = startHour; h <= endHour; h++) {
    for (let m = 0; m < 60; m += 5) {
      if (h === startHour && m < startMinute) continue
      if (h === endHour && m > endMinute) break

      const time = new Date(date)
      time.setHours(h, m, 0, 0)

      currentPrice = tickPrice(currentPrice, basePrice, 0.002)

      const open = currentPrice
      const high = currentPrice * (1 + seededRandom() * 0.003)
      const low = currentPrice * (1 - seededRandom() * 0.003)
      const close = low + seededRandom() * (high - low)
      const volume = Math.floor(seededRandom() * 100000) + 50000

      ticks.push({
        time: time.toISOString(),
        open: Number(open.toFixed(2)),
        high: Number(high.toFixed(2)),
        low: Number(low.toFixed(2)),
        close: Number(close.toFixed(2)),
        volume,
      })
    }
  }

  return ticks
}

/**
 * Format price for Indian Rupees
 */
export function formatPrice(price, options = {}) {
  const { decimals = 2, showSymbol = true, compact = false } = options

  if (compact && Math.abs(price) >= 10000000) {
    return `${showSymbol ? '₹' : ''}${(price / 10000000).toFixed(2)}Cr`
  }
  if (compact && Math.abs(price) >= 100000) {
    return `${showSymbol ? '₹' : ''}${(price / 100000).toFixed(2)}L`
  }
  if (compact && Math.abs(price) >= 1000) {
    return `${showSymbol ? '₹' : ''}${(price / 1000).toFixed(1)}K`
  }

  return `${showSymbol ? '₹' : ''}${price.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`
}

/**
 * Format percentage change
 */
export function formatChange(change, changePercent, options = {}) {
  const { showSign = true, decimals = 2 } = options
  const sign = change >= 0 && showSign ? '+' : ''
  return `${sign}${changePercent.toFixed(decimals)}%`
}

/**
 * Get color for P&L
 */
export function getPnLColor(value) {
  if (value > 0) return 'text-green-600 dark:text-green-400'
  if (value < 0) return 'text-red-600 dark:text-red-400'
  return 'text-gray-600 dark:text-gray-400'
}

/**
 * Get background color for P&L
 */
export function getPnLBgColor(value) {
  if (value > 0) return 'bg-green-100 dark:bg-green-900/30'
  if (value < 0) return 'bg-red-100 dark:bg-red-900/30'
  return 'bg-gray-100 dark:bg-gray-800'
}

/**
 * Generate deterministic stock data for a symbol
 */
export function generateStockData(symbol, basePrice) {
  // Use symbol as seed for consistency
  let hash = 0
  for (let i = 0; i < symbol.length; i++) {
    hash = ((hash << 5) - hash) + symbol.charCodeAt(i)
    hash |= 0
  }
  setSeed(Math.abs(hash))

  const change = (seededRandom() - 0.5) * 4 // -2% to +2%
  const price = basePrice * (1 + change / 100)

  setSeed(Date.now()) // Reset seed

  return {
    symbol,
    price: Number(price.toFixed(2)),
    change: Number((price - basePrice).toFixed(2)),
    changePercent: Number(change.toFixed(2)),
    high: Number((price * (1 + seededRandom() * 0.02)).toFixed(2)),
    low: Number((price * (1 - seededRandom() * 0.02)).toFixed(2)),
    volume: Math.floor(seededRandom() * 2000000) + 500000,
    marketCap: Math.floor(price * (seededRandom() * 1000000000 + 500000000)),
    peRatio: Number((seededRandom() * 40 + 10).toFixed(1)),
    dividendYield: Number((seededRandom() * 3).toFixed(2)),
  }
}

/**
 * Calculate VWAP from ticks
 */
export function calculateVWAP(ticks) {
  if (!ticks.length) return 0
  let totalVolume = 0
  let totalValue = 0

  ticks.forEach(tick => {
    const typicalPrice = (tick.high + tick.low + tick.close) / 3
    totalValue += typicalPrice * tick.volume
    totalVolume += tick.volume
  })

  return totalVolume > 0 ? totalValue / totalVolume : 0
}

/**
 * Calculate technical indicators
 */
export function calculateSMA(data, period) {
  if (data.length < period) return null
  const sum = data.slice(-period).reduce((acc, d) => acc + d.close, 0)
  return sum / period
}

export function calculateEMA(data, period) {
  if (data.length < period) return null
  const multiplier = 2 / (period + 1)
  let ema = data[0].close

  for (let i = 1; i < data.length; i++) {
    ema = (data[i].close - ema) * multiplier + ema
  }

  return ema
}

export function calculateRSI(data, period = 14) {
  if (data.length < period + 1) return 50

  let gains = 0
  let losses = 0

  for (let i = 1; i <= period; i++) {
    const diff = data[i].close - data[i - 1].close
    if (diff >= 0) gains += diff
    else losses -= diff
  }

  let avgGain = gains / period
  let avgLoss = losses / period

  for (let i = period + 1; i < data.length; i++) {
    const diff = data[i].close - data[i - 1].close
    const gain = diff >= 0 ? diff : 0
    const loss = diff < 0 ? -diff : 0

    avgGain = (avgGain * (period - 1) + gain) / period
    avgLoss = (avgLoss * (period - 1) + loss) / period
  }

  if (avgLoss === 0) return 100
  const rs = avgGain / avgLoss
  return 100 - (100 / (1 + rs))
}