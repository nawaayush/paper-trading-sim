import express from 'express'
import { marketEngine } from '../services/marketEngine.js'

const router = express.Router()

// Get all stock quotes
router.get('/quotes', (req, res) => {
  const stocks = marketEngine.getAllStocks()
  res.json({ success: true, data: stocks, timestamp: new Date().toISOString() })
})

// Get single stock quote
router.get('/quote/:symbol', (req, res) => {
  const { symbol } = req.params
  const stock = marketEngine.getStock(symbol)
  if (!stock) {
    return res.status(404).json({ error: 'Stock not found' })
  }
  res.json({ success: true, data: stock })
})

// Get price history
router.get('/history/:symbol', (req, res) => {
  const { symbol } = req.params
  const { timeframe = '1D' } = req.query
  const history = marketEngine.getHistory(symbol, timeframe)
  if (!history) {
    return res.status(404).json({ error: 'Stock not found' })
  }
  res.json({ success: true, data: history, timeframe })
})

// Search stocks
router.get('/search', (req, res) => {
  const { q } = req.query
  if (!q) {
    return res.status(400).json({ error: 'Query required' })
  }
  const results = marketEngine.search(q)
  res.json({ success: true, data: results })
})

// Reset prices (dev only)
router.post('/reset', (req, res) => {
  marketEngine.resetPrices()
  res.json({ success: true, message: 'Prices reset' })
})

export default router