import express from 'express'
import { getDB } from '../services/db.js'
import { v4 as uuidv4 } from 'uuid'

const router = express.Router()
const INITIAL_CASH = 100000
const BROKERAGE_RATE = 0.0003
const STT_RATE = 0.001
const EXCHANGE_TXN_RATE = 0.0000345
const GST_RATE = 0.18
const SEBI_RATE = 0.000001
const STAMP_DUTY_RATE = 0.00015

function calculateFees(side, quantity, price) {
  const turnover = quantity * price
  const brokerage = Math.min(turnover * BROKERAGE_RATE, 20)
  const exchangeTxn = turnover * EXCHANGE_TXN_RATE
  const gst = (brokerage + exchangeTxn) * GST_RATE
  const sebi = turnover * SEBI_RATE
  const stampDuty = side === 'BUY' ? turnover * STAMP_DUTY_RATE : 0
  const stt = side === 'SELL' ? turnover * STT_RATE : 0
  return {
    brokerage: Number(brokerage.toFixed(2)),
    exchangeTxn: Number(exchangeTxn.toFixed(2)),
    gst: Number(gst.toFixed(2)),
    sebi: Number(sebi.toFixed(2)),
    stampDuty: Number(stampDuty.toFixed(2)),
    stt: Number(stt.toFixed(2)),
    total: Number((brokerage + exchangeTxn + gst + sebi + stampDuty + stt).toFixed(2)),
  }
}

// Get portfolio summary
router.get('/summary', (req, res) => {
  const db = getDB()
  const portfolio = db.prepare('SELECT * FROM portfolios WHERE user_id = ?').get('demo-user')
  const holdings = db.prepare('SELECT * FROM holdings WHERE portfolio_id = ?').all(portfolio.id)
  res.json({ success: true, data: { ...portfolio, holdings } })
})

// Get holdings
router.get('/holdings', (req, res) => {
  const db = getDB()
  const portfolio = db.prepare('SELECT id FROM portfolios WHERE user_id = ?').get('demo-user')
  const holdings = db.prepare('SELECT * FROM holdings WHERE portfolio_id = ?').all(portfolio.id)
  res.json({ success: true, data: holdings })
})

// Get orders
router.get('/orders', (req, res) => {
  const db = getDB()
  const portfolio = db.prepare('SELECT id FROM portfolios WHERE user_id = ?').get('demo-user')
  const orders = db.prepare('SELECT * FROM orders WHERE portfolio_id = ? ORDER BY created_at DESC').all(portfolio.id)
  res.json({ success: true, data: orders })
})

// Get trades
router.get('/trades', (req, res) => {
  const db = getDB()
  const portfolio = db.prepare('SELECT id FROM portfolios WHERE user_id = ?').get('demo-user')
  const trades = db.prepare('SELECT * FROM trades WHERE portfolio_id = ? ORDER BY created_at DESC').all(portfolio.id)
  res.json({ success: true, data: trades })
})

// Place order
router.post('/orders', (req, res) => {
  const db = getDB()
  const { symbol, name, side, type, quantity, price, stopLoss, target } = req.body

  if (!symbol || !side || !type || !quantity || !price) {
    return res.status(400).json({ error: 'Missing required fields' })
  }
  if (!['BUY', 'SELL'].includes(side)) {
    return res.status(400).json({ error: 'Invalid side' })
  }
  if (!['MARKET', 'LIMIT'].includes(type)) {
    return res.status(400).json({ error: 'Invalid order type' })
  }
  if (quantity <= 0 || !Number.isInteger(quantity)) {
    return res.status(400).json({ error: 'Quantity must be positive integer' })
  }
  if (price <= 0) {
    return res.status(400).json({ error: 'Price must be positive' })
  }

  const portfolio = db.prepare('SELECT * FROM portfolios WHERE user_id = ?').get('demo-user')
  const fees = calculateFees(side, quantity, price)
  const total = side === 'BUY' ? quantity * price + fees.total : quantity * price - fees.total

  const executeOrder = db.transaction(() => {
    if (side === 'BUY') {
      if (total > portfolio.cash) {
        throw new Error('Insufficient funds')
      }
      // Update cash
      db.prepare('UPDATE portfolios SET cash = cash - ?, updated_at = datetime("now") WHERE id = ?').run(total, portfolio.id)

      // Update holdings
      const existing = db.prepare('SELECT * FROM holdings WHERE portfolio_id = ? AND symbol = ?').get(portfolio.id, symbol)
      if (existing) {
        const newQty = existing.quantity + quantity
        const newAvg = ((existing.quantity * existing.avg_price) + (quantity * price)) / newQty
        db.prepare('UPDATE holdings SET quantity = ?, avg_price = ?, updated_at = datetime("now") WHERE id = ?').run(newQty, newAvg, existing.id)
      } else {
        db.prepare('INSERT INTO holdings (id, portfolio_id, symbol, name, quantity, avg_price, stop_loss, target) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
          uuidv4(), portfolio.id, symbol, name, quantity, price, stopLoss || null, target || null
        )
      }
    } else {
      const existing = db.prepare('SELECT * FROM holdings WHERE portfolio_id = ? AND symbol = ?').get(portfolio.id, symbol)
      if (!existing || existing.quantity < quantity) {
        throw new Error('Insufficient holdings to sell')
      }
      // Update cash
      db.prepare('UPDATE portfolios SET cash = cash + ?, realized_pnl = realized_pnl + ?, updated_at = datetime("now") WHERE id = ?').run(
        total, (price - existing.avg_price) * quantity - fees.total, portfolio.id
      )

      // Update holdings
      if (existing.quantity === quantity) {
        db.prepare('DELETE FROM holdings WHERE id = ?').run(existing.id)
      } else {
        db.prepare('UPDATE holdings SET quantity = quantity - ?, updated_at = datetime("now") WHERE id = ?').run(quantity, existing.id)
      }
    }

    // Insert order
    const orderId = uuidv4()
    db.prepare(`
      INSERT INTO orders (id, portfolio_id, symbol, name, side, type, quantity, price, status, fees, executed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(orderId, portfolio.id, symbol, name, side, type, quantity, price, type === 'MARKET' ? 'EXECUTED' : 'OPEN', fees.total, type === 'MARKET' ? new Date().toISOString() : null)

    // Insert trade if market order
    if (type === 'MARKET') {
      db.prepare(`
        INSERT INTO trades (id, portfolio_id, symbol, name, side, quantity, price, fees)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(uuidv4(), portfolio.id, symbol, name, side, quantity, price, fees.total)
    }

    return { orderId, status: type === 'MARKET' ? 'EXECUTED' : 'OPEN', fees }
  })

  try {
    const result = executeOrder()
    res.json({ success: true, data: result })
  } catch (error) {
    res.status(400).json({ error: error.message })
  }
})

// Cancel order
router.delete('/orders/:id', (req, res) => {
  const db = getDB()
  const { id } = req.params
  const portfolio = db.prepare('SELECT id FROM portfolios WHERE user_id = ?').get('demo-user')
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND portfolio_id = ?').get(id, portfolio.id)

  if (!order) {
    return res.status(404).json({ error: 'Order not found' })
  }
  if (order.status !== 'OPEN') {
    return res.status(400).json({ error: 'Order cannot be cancelled' })
  }

  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run('CANCELLED', id)
  res.json({ success: true, message: 'Order cancelled' })
})

// Reset portfolio
router.post('/reset', (req, res) => {
  const db = getDB()
  const reset = db.transaction(() => {
    db.prepare('UPDATE portfolios SET cash = ?, realized_pnl = 0, updated_at = datetime("now") WHERE user_id = ?').run(INITIAL_CASH, 'demo-user')
    db.prepare('DELETE FROM holdings WHERE portfolio_id IN (SELECT id FROM portfolios WHERE user_id = ?)').run('demo-user')
    db.prepare('DELETE FROM orders WHERE portfolio_id IN (SELECT id FROM portfolios WHERE user_id = ?)').run('demo-user')
    db.prepare('DELETE FROM trades WHERE portfolio_id IN (SELECT id FROM portfolios WHERE user_id = ?)').run('demo-user')
  })
  reset()
  res.json({ success: true, message: 'Portfolio reset' })
})

export default router