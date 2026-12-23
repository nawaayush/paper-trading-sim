import express from 'express'
import { getDB } from '../services/db.js'
import { v4 as uuidv4 } from 'uuid'

const router = express.Router()

// Get income
router.get('/income', (req, res) => {
  const db = getDB()
  const income = db.prepare('SELECT * FROM finance_income WHERE user_id = ? ORDER BY date DESC').all('demo-user')
  res.json({ success: true, data: income })
})

// Add income
router.post('/income', (req, res) => {
  const { amount, category, description, date } = req.body
  if (!amount || !category) {
    return res.status(400).json({ error: 'Amount and category required' })
  }
  if (amount <= 0) {
    return res.status(400).json({ error: 'Amount must be positive' })
  }

  const db = getDB()
  const id = uuidv4()
  db.prepare('INSERT INTO finance_income (id, user_id, amount, category, description, date) VALUES (?, ?, ?, ?, ?, ?)').run(
    id, 'demo-user', amount, category, description || '', date || new Date().toISOString().split('T')[0]
  )
  res.status(201).json({ success: true, data: { id, amount, category, description, date } })
})

// Delete income
router.delete('/income/:id', (req, res) => {
  const db = getDB()
  const result = db.prepare('DELETE FROM finance_income WHERE id = ? AND user_id = ?').run(req.params.id, 'demo-user')
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Income entry not found' })
  }
  res.json({ success: true, message: 'Deleted' })
})

// Get expenses
router.get('/expenses', (req, res) => {
  const db = getDB()
  const expenses = db.prepare('SELECT * FROM finance_expenses WHERE user_id = ? ORDER BY date DESC').all('demo-user')
  res.json({ success: true, data: expenses })
})

// Add expense
router.post('/expenses', (req, res) => {
  const { amount, category, description, date } = req.body
  if (!amount || !category) {
    return res.status(400).json({ error: 'Amount and category required' })
  }
  if (amount <= 0) {
    return res.status(400).json({ error: 'Amount must be positive' })
  }

  const db = getDB()
  const id = uuidv4()
  db.prepare('INSERT INTO finance_expenses (id, user_id, amount, category, description, date) VALUES (?, ?, ?, ?, ?, ?)').run(
    id, 'demo-user', amount, category, description || '', date || new Date().toISOString().split('T')[0]
  )
  res.status(201).json({ success: true, data: { id, amount, category, description, date } })
})

// Delete expense
router.delete('/expenses/:id', (req, res) => {
  const db = getDB()
  const result = db.prepare('DELETE FROM finance_expenses WHERE id = ? AND user_id = ?').run(req.params.id, 'demo-user')
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Expense entry not found' })
  }
  res.json({ success: true, message: 'Deleted' })
})

// Get budgets
router.get('/budgets', (req, res) => {
  const db = getDB()
  const budgets = db.prepare('SELECT * FROM budgets WHERE user_id = ?').all('demo-user')
  res.json({ success: true, data: budgets })
})

// Set budget
router.post('/budget', (req, res) => {
  const { category, amount } = req.body
  if (!category || amount === undefined) {
    return res.status(400).json({ error: 'Category and amount required' })
  }
  if (amount < 0) {
    return res.status(400).json({ error: 'Amount must be non-negative' })
  }

  const db = getDB()
  const existing = db.prepare('SELECT * FROM budgets WHERE user_id = ? AND category = ?').get('demo-user', category)
  if (existing) {
    db.prepare('UPDATE budgets SET amount = ?, updated_at = datetime("now") WHERE id = ?').run(amount, existing.id)
  } else {
    db.prepare('INSERT INTO budgets (id, user_id, category, amount) VALUES (?, ?, ?, ?)').run(uuidv4(), 'demo-user', category, amount)
  }
  res.json({ success: true, message: 'Budget set' })
})

// Get summary
router.get('/summary', (req, res) => {
  const { month, year } = req.query
  const m = parseInt(month) || new Date().getMonth()
  const y = parseInt(year) || new Date().getFullYear()

  const db = getDB()
  const startDate = `${y}-${String(m + 1).padStart(2, '0')}-01`
  const endDate = new Date(y, m + 1, 0).toISOString().split('T')[0]

  const income = db.prepare('SELECT COALESCE(SUM(amount), 0) as total FROM finance_income WHERE user_id = ? AND date >= ? AND date <= ?').get('demo-user', startDate, endDate)
  const expenses = db.prepare('SELECT COALESCE(SUM(amount), 0) as total FROM finance_expenses WHERE user_id = ? AND date >= ? AND date <= ?').get('demo-user', startDate, endDate)

  const incomeByCategory = db.prepare('SELECT category, SUM(amount) as total FROM finance_income WHERE user_id = ? AND date >= ? AND date <= ? GROUP BY category').all('demo-user', startDate, endDate)
  const expenseByCategory = db.prepare('SELECT category, SUM(amount) as total FROM finance_expenses WHERE user_id = ? AND date >= ? AND date <= ? GROUP BY category').all('demo-user', startDate, endDate)

  const budgets = db.prepare('SELECT * FROM budgets WHERE user_id = ?').all('demo-user')

  res.json({
    success: true,
    data: {
      month: m,
      year: y,
      totalIncome: income.total,
      totalExpenses: expenses.total,
      savings: income.total - expenses.total,
      savingsRate: income.total > 0 ? ((income.total - expenses.total) / income.total * 100) : 0,
      incomeByCategory,
      expenseByCategory,
      budgets,
    }
  })
})

// Export CSV
router.get('/export/:type', (req, res) => {
  const { type } = req.params
  const db = getDB()
  let data, headers

  if (type === 'income') {
    data = db.prepare('SELECT * FROM finance_income WHERE user_id = ? ORDER BY date DESC').all('demo-user')
    headers = ['Date', 'Category', 'Amount', 'Description']
  } else if (type === 'expenses') {
    data = db.prepare('SELECT * FROM finance_expenses WHERE user_id = ? ORDER BY date DESC').all('demo-user')
    headers = ['Date', 'Category', 'Amount', 'Description']
  } else {
    return res.status(400).json({ error: 'Invalid type' })
  }

  const rows = data.map(d => [d.date, d.category, d.amount, d.description || ''])
  const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n')

  res.setHeader('Content-Type', 'text/csv')
  res.setHeader('Content-Disposition', `attachment; filename=${type}_${new Date().toISOString().split('T')[0]}.csv`)
  res.send(csv)
})

export default router