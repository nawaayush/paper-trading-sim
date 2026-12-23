import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { api } from '../services/api'
import { v4 as uuidv4 } from 'uuid'

const PortfolioContext = createContext(null)

const INITIAL_CASH = 100000
const BROKERAGE_RATE = 0.0003 // 0.03%
const STT_RATE = 0.001 // 0.1% on sell side
const EXCHANGE_TXN_RATE = 0.0000345 // 0.00345%
const GST_RATE = 0.18 // 18% on brokerage + exchange charges
const SEBI_RATE = 0.000001 // 0.0001%
const STAMP_DUTY_RATE = 0.00015 // 0.015% on buy side

export function PortfolioProvider({ children }) {
  const [holdings, setHoldings] = useState(() => {
    const stored = localStorage.getItem('pt_holdings')
    return stored ? JSON.parse(stored) : []
  })
  const [orders, setOrders] = useState(() => {
    const stored = localStorage.getItem('pt_orders')
    return stored ? JSON.parse(stored) : []
  })
  const [trades, setTrades] = useState(() => {
    const stored = localStorage.getItem('pt_trades')
    return stored ? JSON.parse(stored) : []
  })
  const [cash, setCash] = useState(() => {
    const stored = localStorage.getItem('pt_cash')
    return stored ? parseFloat(stored) : INITIAL_CASH
  })
  const [realizedPnl, setRealizedPnl] = useState(() => {
    const stored = localStorage.getItem('pt_realized_pnl')
    return stored ? parseFloat(stored) : 0
  })
  const [loading, setLoading] = useState(false)

  // Persist to localStorage
  useEffect(() => { localStorage.setItem('pt_holdings', JSON.stringify(holdings)) }, [holdings])
  useEffect(() => { localStorage.setItem('pt_orders', JSON.stringify(orders)) }, [orders])
  useEffect(() => { localStorage.setItem('pt_trades', JSON.stringify(trades)) }, [trades])
  useEffect(() => { localStorage.setItem('pt_cash', cash.toFixed(2)) }, [cash])
  useEffect(() => { localStorage.setItem('pt_realized_pnl', realizedPnl.toFixed(2)) }, [realizedPnl])

  // Calculate fees
  const calculateFees = useCallback((side, quantity, price) => {
    const turnover = quantity * price
    const brokerage = Math.min(turnover * BROKERAGE_RATE, 20) // Max ₹20 per order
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
  }, [])

  // Execute market order
  const executeMarketOrder = useCallback(async (symbol, name, side, quantity, price, stopLoss, target) => {
    const fees = calculateFees(side, quantity, price)
    const total = side === 'BUY' ? quantity * price + fees.total : quantity * price - fees.total

    if (side === 'BUY' && total > cash) {
      throw new Error('Insufficient funds')
    }

    if (side === 'SELL') {
      const holding = holdings.find(h => h.symbol === symbol)
      if (!holding || holding.quantity < quantity) {
        throw new Error('Insufficient holdings to sell')
      }
    }

    const trade = {
      id: uuidv4(),
      symbol,
      name,
      side,
      quantity,
      price,
      fees: fees.total,
      timestamp: new Date().toISOString(),
      stopLoss,
      target,
    }

    // Update cash
    setCash(prev => Number((prev + (side === 'SELL' ? total : -total)).toFixed(2)))

    // Update holdings
    setHoldings(prev => {
      const existing = prev.find(h => h.symbol === symbol)
      if (side === 'BUY') {
        if (existing) {
          const newQty = existing.quantity + quantity
          const newAvg = ((existing.quantity * existing.avgPrice) + (quantity * price)) / newQty
          return prev.map(h =>
            h.symbol === symbol
              ? { ...h, quantity: newQty, avgPrice: Number(newAvg.toFixed(2)) }
              : h
          )
        } else {
          return [...prev, { symbol, name, quantity, avgPrice: price, stopLoss, target }]
        }
      } else {
        if (existing.quantity === quantity) {
          return prev.filter(h => h.symbol !== symbol)
        } else {
          return prev.map(h =>
            h.symbol === symbol
              ? { ...h, quantity: h.quantity - quantity }
              : h
          )
        }
      }
    })

    // Add to trades
    setTrades(prev => [trade, ...prev])

    // Add to orders as executed
    const order = {
      id: uuidv4(),
      symbol,
      name,
      side,
      type: 'MARKET',
      quantity,
      price,
      status: 'EXECUTED',
      timestamp: new Date().toISOString(),
      fees: fees.total,
    }
    setOrders(prev => [order, ...prev])

    return trade
  }, [cash, holdings, calculateFees])

  // Place limit order
  const placeLimitOrder = useCallback(async (symbol, name, side, quantity, limitPrice, stopLoss, target) => {
    if (side === 'BUY') {
      const estimatedTotal = quantity * limitPrice * 1.001 // Rough estimate with fees
      if (estimatedTotal > cash) {
        throw new Error('Insufficient funds for limit order')
      }
    } else {
      const holding = holdings.find(h => h.symbol === symbol)
      if (!holding || holding.quantity < quantity) {
        throw new Error('Insufficient holdings for limit order')
      }
    }

    const order = {
      id: uuidv4(),
      symbol,
      name,
      side,
      type: 'LIMIT',
      quantity,
      price: limitPrice,
      status: 'OPEN',
      timestamp: new Date().toISOString(),
      fees: 0,
      stopLoss,
      target,
    }

    setOrders(prev => [order, ...prev])
    return order
  }, [cash, holdings])

  // Cancel order
  const cancelOrder = useCallback((orderId) => {
    setOrders(prev => prev.map(o =>
      o.id === orderId && o.status === 'OPEN' ? { ...o, status: 'CANCELLED' } : o
    ))
  }, [])

  // Check and execute stop loss / target orders
  const checkStopLossTarget = useCallback((symbol, currentPrice) => {
    setHoldings(prev => {
      const holding = prev.find(h => h.symbol === symbol)
      if (!holding) return prev

      let shouldSell = false
      let reason = ''

      if (holding.stopLoss && currentPrice <= holding.stopLoss) {
        shouldSell = true
        reason = 'STOP_LOSS'
      } else if (holding.target && currentPrice >= holding.target) {
        shouldSell = true
        reason = 'TARGET'
      }

      if (shouldSell) {
        // Execute sell at current price
        const fees = calculateFees('SELL', holding.quantity, currentPrice)
        const total = holding.quantity * currentPrice - fees.total

        setCash(c => Number((c + total).toFixed(2)))
        setRealizedPnl(p => Number((p + (currentPrice - holding.avgPrice) * holding.quantity - fees.total).toFixed(2)))

        const trade = {
          id: uuidv4(),
          symbol,
          name: holding.name,
          side: 'SELL',
          quantity: holding.quantity,
          price: currentPrice,
          fees: fees.total,
          timestamp: new Date().toISOString(),
          autoExit: reason,
        }
        setTrades(t => [trade, ...t])

        const order = {
          id: uuidv4(),
          symbol,
          name: holding.name,
          side: 'SELL',
          type: 'MARKET',
          quantity: holding.quantity,
          price: currentPrice,
          status: 'EXECUTED',
          timestamp: new Date().toISOString(),
          fees: fees.total,
          autoExit: reason,
        }
        setOrders(o => [order, ...o])

        return prev.filter(h => h.symbol !== symbol)
      }

      return prev
    })
  }, [calculateFees])

  // Reset demo wallet
  const resetWallet = useCallback(() => {
    setHoldings([])
    setOrders([])
    setTrades([])
    setCash(INITIAL_CASH)
    setRealizedPnl(0)
    localStorage.clear()
    localStorage.setItem('pt_cash', INITIAL_CASH.toFixed(2))
    localStorage.setItem('pt_realized_pnl', '0')
  }, [])

  // Calculate portfolio metrics
  const getPortfolioValue = useCallback((marketPrices) => {
    let investedValue = 0
    let currentValue = 0
    let dayChange = 0

    holdings.forEach(h => {
      const price = marketPrices[h.symbol] || h.avgPrice
      const prevClose = price / (1 + (marketPrices[`${h.symbol}_change`] || 0) / 100)
      investedValue += h.quantity * h.avgPrice
      currentValue += h.quantity * price
      dayChange += h.quantity * (price - prevClose)
    })

    return {
      investedValue: Number(investedValue.toFixed(2)),
      currentValue: Number(currentValue.toFixed(2)),
      unrealizedPnl: Number((currentValue - investedValue).toFixed(2)),
      dayChange: Number(dayChange.toFixed(2)),
      dayChangePercent: investedValue > 0 ? Number(((dayChange / investedValue) * 100).toFixed(2)) : 0,
      totalPnl: Number((currentValue - investedValue + realizedPnl).toFixed(2)),
      totalPnlPercent: investedValue > 0 ? Number((((currentValue - investedValue + realizedPnl) / investedValue) * 100).toFixed(2)) : 0,
    }
  }, [holdings, realizedPnl])

  // Get holdings with live data
  const getHoldingsWithLiveData = useCallback((marketPrices) => {
    return holdings.map(h => {
      const price = marketPrices[h.symbol] || h.avgPrice
      const change = marketPrices[`${h.symbol}_change`] || 0
      const invested = h.quantity * h.avgPrice
      const current = h.quantity * price
      const pnl = current - invested
      const pnlPercent = invested > 0 ? (pnl / invested) * 100 : 0

      return {
        ...h,
        ltp: price,
        change,
        changePercent: change,
        investedValue: Number(invested.toFixed(2)),
        currentValue: Number(current.toFixed(2)),
        unrealizedPnl: Number(pnl.toFixed(2)),
        unrealizedPnlPercent: Number(pnlPercent.toFixed(2)),
      }
    })
  }, [holdings])

  // Allocation for donut chart
  const getAllocation = useCallback((marketPrices) => {
    const holdingsWithData = getHoldingsWithLiveData(marketPrices)
    const total = holdingsWithData.reduce((sum, h) => sum + h.currentValue, 0) + cash

    return [
      ...holdingsWithData.map(h => ({
        name: h.symbol.replace('.NS', ''),
        value: h.currentValue,
        color: `hsl(${(Math.random() * 360)}, 70%, 50%)`,
      })),
      { name: 'Cash', value: cash, color: '#6b7280' },
    ].filter(item => item.value > 0)
  }, [holdings, cash, getHoldingsWithLiveData])

  // Equity curve data
  const getEquityCurve = useCallback(() => {
    // In a real app, this would come from daily snapshots
    // For now, generate mock data based on trades
    const points = []
    let runningValue = INITIAL_CASH
    let runningCash = INITIAL_CASH

    // Add initial point
    points.push({ date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], value: INITIAL_CASH })

    // Generate daily points for last 30 days
    for (let i = 29; i >= 0; i--) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
      const dayTrades = trades.filter(t => t.timestamp.startsWith(date.toISOString().split('T')[0]))

      dayTrades.forEach(t => {
        if (t.side === 'BUY') {
          runningCash -= t.quantity * t.price + t.fees
        } else {
          runningCash += t.quantity * t.price - t.fees
        }
      })

      // Estimate portfolio value (simplified)
      runningValue = runningCash + (INITIAL_CASH - runningCash) * 1.02 // Assume 2% gain on invested
      points.push({ date: date.toISOString().split('T')[0], value: Number(runningValue.toFixed(2)) })
    }

    return points
  }, [trades])

  const value = {
    holdings,
    orders,
    trades,
    cash,
    realizedPnl,
    loading,
    executeMarketOrder,
    placeLimitOrder,
    cancelOrder,
    checkStopLossTarget,
    resetWallet,
    getPortfolioValue,
    getHoldingsWithLiveData,
    getAllocation,
    getEquityCurve,
    calculateFees,
  }

  return (
    <PortfolioContext.Provider value={value}>
      {children}
    </PortfolioContext.Provider>
  )
}

export function usePortfolio() {
  const context = useContext(PortfolioContext)
  if (!context) {
    throw new Error('usePortfolio must be used within a PortfolioProvider')
  }
  return context
}