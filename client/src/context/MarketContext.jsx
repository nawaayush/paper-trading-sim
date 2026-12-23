import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { api } from '../services/api'
import { generateMockPriceHistory, tickPrice } from '../utils/marketEngine'

const MarketContext = createContext(null)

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

const TIMEFRAMES = {
  '1D': { points: 78, interval: '5m', label: '1D' },
  '1W': { points: 35, interval: '1h', label: '1W' },
  '1M': { points: 30, interval: '1d', label: '1M' },
  '1Y': { points: 52, interval: '1w', label: '1Y' },
}

export function MarketProvider({ children }) {
  const [stocks, setStocks] = useState(() => INDIAN_STOCKS.map(s => ({
    ...s,
    price: s.basePrice,
    change: 0,
    changePercent: 0,
    high: s.basePrice * 1.02,
    low: s.basePrice * 0.98,
    volume: Math.floor(Math.random() * 1000000) + 500000,
  })))
  const [watchlist, setWatchlist] = useState(['RELIANCE.NS', 'TCS.NS', 'INFY.NS', 'HDFCBANK.NS'])
  const [selectedSymbol, setSelectedSymbol] = useState('RELIANCE.NS')
  const [timeframe, setTimeframe] = useState('1D')
  const [priceHistory, setPriceHistory] = useState([])
  const [loading, setLoading] = useState(false)
  const [marketOpen, setMarketOpen] = useState(false)
  const tickIntervalRef = useRef(null)
  const historyIntervalRef = useRef(null)

  // Initialize price history for selected symbol
  useEffect(() => {
    const history = generateMockPriceHistory(stocks.find(s => s.symbol === selectedSymbol)?.basePrice || 2450, TIMEFRAMES[timeframe].points)
    setPriceHistory(history)
  }, [selectedSymbol, timeframe])

  // Market hours check (IST: 9:15 AM - 3:30 PM, Mon-Fri)
  const checkMarketHours = useCallback(() => {
    const now = new Date()
    const istOffset = 5.5 * 60 * 60 * 1000 // IST is UTC+5:30
    const istNow = new Date(now.getTime() + istOffset)
    const day = istNow.getUTCDay()
    const hours = istNow.getUTCHours()
    const minutes = istNow.getUTCMinutes()
    const totalMinutes = hours * 60 + minutes
    const isOpen = day >= 1 && day <= 5 && totalMinutes >= 555 && totalMinutes <= 930 // 9:15 = 555, 15:30 = 930
    setMarketOpen(isOpen)
    return isOpen
  }, [])

  // Start price ticking
  useEffect(() => {
    checkMarketHours()
    const isOpen = checkMarketHours()

    const tick = () => {
      setStocks(prev => prev.map(stock => {
        const ticked = tickPrice(stock.price, stock.basePrice, 0.003)
        const change = ticked - stock.basePrice
        const changePercent = (change / stock.basePrice) * 100
        return {
          ...stock,
          price: ticked,
          change,
          changePercent,
          high: Math.max(stock.high, ticked),
          low: Math.min(stock.low, ticked),
          volume: stock.volume + Math.floor(Math.random() * 10000) + 1000,
        }
      }))
    }

    // Tick every 3-5 seconds
    const interval = setInterval(tick, 4000)
    tickIntervalRef.current = interval

    return () => {
      if (tickIntervalRef.current) clearInterval(tickIntervalRef.current)
    }
  }, [checkMarketHours])

  // Update price history periodically
  useEffect(() => {
    const updateHistory = () => {
      setPriceHistory(prev => {
        const currentStock = stocks.find(s => s.symbol === selectedSymbol)
        if (!currentStock || prev.length === 0) return prev

        const lastPoint = prev[prev.length - 1]
        const newTime = new Date(lastPoint.time)

        // Add appropriate time increment based on timeframe
        switch (timeframe) {
          case '1D': newTime.setMinutes(newTime.getMinutes() + 5); break
          case '1W': newTime.setHours(newTime.getHours() + 1); break
          case '1M': newTime.setDate(newTime.getDate() + 1); break
          case '1Y': newTime.setDate(newTime.getDate() + 7); break
        }

        return [...prev.slice(1), {
          time: newTime.toISOString(),
          open: lastPoint.close,
          high: Math.max(lastPoint.close, currentStock.price * (1 + Math.random() * 0.005)),
          low: Math.min(lastPoint.close, currentStock.price * (1 - Math.random() * 0.005)),
          close: currentStock.price,
          volume: Math.floor(Math.random() * 50000) + 10000,
        }]
      })
    }

    historyIntervalRef.current = setInterval(updateHistory, 15000)
    return () => {
      if (historyIntervalRef.current) clearInterval(historyIntervalRef.current)
    }
  }, [selectedSymbol, timeframe, stocks])

  const searchStocks = useCallback((query) => {
    if (!query) return stocks
    const q = query.toUpperCase()
    return stocks.filter(s =>
      s.symbol.includes(q) || s.name.toUpperCase().includes(q)
    )
  }, [stocks])

  const toggleWatchlist = useCallback((symbol) => {
    setWatchlist(prev =>
      prev.includes(symbol)
        ? prev.filter(s => s !== symbol)
        : [...prev, symbol]
    )
  }, [])

  const getStock = useCallback((symbol) => {
    return stocks.find(s => s.symbol === symbol)
  }, [stocks])

  const refreshData = useCallback(async () => {
    setLoading(true)
    try {
      // In production, fetch from API
      // const data = await api.market.getQuotes(watchlist)
      // setStocks(data)
    } catch (error) {
      console.error('Failed to refresh market data:', error)
    } finally {
      setLoading(false)
    }
  }, [watchlist])

  const value = {
    stocks,
    watchlist,
    selectedSymbol,
    setSelectedSymbol,
    timeframe,
    setTimeframe,
    priceHistory,
    loading,
    marketOpen,
    searchStocks,
    toggleWatchlist,
    getStock,
    refreshData,
    timeframes: Object.keys(TIMEFRAMES),
  }

  return (
    <MarketContext.Provider value={value}>
      {children}
    </MarketContext.Provider>
  )
}

export function useMarket() {
  const context = useContext(MarketContext)
  if (!context) {
    throw new Error('useMarket must be used within a MarketProvider')
  }
  return context
}