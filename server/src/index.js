import express from 'express'
import cors from 'cors'
import { errorHandler } from './middleware/errorHandler.js'
import marketRoutes from './routes/market.js'
import portfolioRoutes from './routes/portfolio.js'
import financeRoutes from './routes/finance.js'
import { initDB } from './services/db.js'

const app = express()
const PORT = process.env.PORT || 3001

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Initialize database
initDB()

// Routes
app.use('/api/market', marketRoutes)
app.use('/api/portfolio', portfolioRoutes)
app.use('/api/finance', financeRoutes)

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found', path: req.path })
})

// Error handler
app.use(errorHandler)

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`)
})

export default app