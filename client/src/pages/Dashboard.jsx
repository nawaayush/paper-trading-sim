import React, { useState, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  TrendingUp, TrendingDown, Wallet, PieChart, BarChart3,
  Activity, DollarSign, ArrowUpRight, ArrowDownRight
} from 'lucide-react'
import { usePortfolio } from '../context/PortfolioContext'
import { useMarket } from '../context/MarketContext'
import { useShortcuts } from '../context/ShortcutsContext'
import { formatPrice, getPnLColor } from '../utils/marketEngine'
import { toast } from 'react-hot-toast'

export function Dashboard() {
  const { cash, holdings, trades, getPortfolioValue, getAllocation, getEquityCurve, resetWallet } = usePortfolio()
  const { stocks, marketOpen, selectedSymbol, setSelectedSymbol } = useMarket()
  const { register } = useShortcuts()
  const [showResetConfirm, setShowResetConfirm] = useState(false)

  const marketPrices = useMemo(() => {
    const prices = {}
    stocks.forEach(s => {
      prices[s.symbol] = s.price
      prices[`${s.symbol}_change`] = s.changePercent
    })
    return prices
  }, [stocks])

  const portfolio = getPortfolioValue(marketPrices)
  const allocation = getAllocation(marketPrices)
  const equityCurve = getEquityCurve()

  useEffect(() => {
    register('m', () => toast.success('Music toggled'))
  }, [register])

  return (
    <div className="p-4 lg:p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-text-primary">Dashboard</h1>
          <p className="text-text-muted mt-1">Welcome back, Demo User</p>
        </div>
        <div className="flex items-center gap-3">
          <div className={`px-3 py-1.5 rounded-full text-sm font-medium ${
            marketOpen ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' : 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400'
          }`}>
            {marketOpen ? 'Market Open' : 'Market Closed'}
          </div>
          <button
            onClick={() => setShowResetConfirm(true)}
            className="btn-secondary text-sm"
          >
            Reset Wallet
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Available Cash"
          value={formatPrice(cash)}
          icon={<Wallet className="w-5 h-5" />}
          color="blue"
        />
        <KPICard
          title="Invested Value"
          value={formatPrice(portfolio.investedValue)}
          icon={<PieChart className="w-5 h-5" />}
          color="purple"
        />
        <KPICard
          title="Portfolio Value"
          value={formatPrice(portfolio.currentValue + cash)}
          icon={<BarChart3 className="w-5 h-5" />}
          color="green"
        />
        <KPICard
          title="Total P&L"
          value={formatPrice(portfolio.totalPnl)}
          change={portfolio.totalPnlPercent}
          icon={<TrendingUp className="w-5 h-5" />}
          color={portfolio.totalPnl >= 0 ? 'green' : 'red'}
        />
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Equity Curve */}
        <div className="lg:col-span-2 card">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-text-primary">Equity Curve</h2>
            <div className="flex gap-2">
              {['1W', '1M', '3M', '1Y'].map(tf => (
                <button key={tf} className="px-3 py-1 text-sm rounded-lg bg-surface-100 dark:bg-surface-800 text-text-secondary hover:bg-surface-200 dark:hover:bg-surface-700 transition-colors">
                  {tf}
                </button>
              ))}
            </div>
          </div>
          <div className="h-64">
            <svg viewBox="0 0 400 200" className="w-full h-full">
              <defs>
                <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent-500)" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="var(--accent-500)" stopOpacity="0" />
                </linearGradient>
              </defs>
              {equityCurve.length > 1 && (
                <>
                  <path
                    d={`M 0 ${200 - ((equityCurve[0].value - 90000) / 20000) * 200} ${equityCurve.map((p, i) => `L ${i * 400 / (equityCurve.length - 1)} ${200 - ((p.value - 90000) / 20000) * 200}`).join(' ')}`}
                    fill="none"
                    stroke="var(--accent-500)"
                    strokeWidth="2"
                  />
                  <path
                    d={`M 0 ${200 - ((equityCurve[0].value - 90000) / 20000) * 200} ${equityCurve.map((p, i) => `L ${i * 400 / (equityCurve.length - 1)} ${200 - ((p.value - 90000) / 20000) * 200}`).join(' ')} L 400 200 L 0 200 Z`}
                    fill="url(#equityGradient)"
                  />
                </>
              )}
            </svg>
          </div>
        </div>

        {/* Allocation Donut */}
        <div className="card">
          <h2 className="text-lg font-semibold text-text-primary mb-6">Allocation</h2>
          <div className="relative w-48 h-48 mx-auto">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
              {allocation.reduce((acc, item, i) => {
                const total = allocation.reduce((s, a) => s + a.value, 0)
                const percentage = (item.value / total) * 100
                const prevPercentage = allocation.slice(0, i).reduce((s, a) => s + (a.value / total) * 100, 0)
                acc.push(
                  <circle
                    key={item.name}
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    stroke={item.color}
                    strokeWidth="12"
                    strokeDasharray={`${percentage * 2.51} ${251 - percentage * 2.51}`}
                    strokeDashoffset={-prevPercentage * 2.51}
                    strokeLinecap="round"
                  />
                )
                return acc
              }, [])}
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <p className="text-xs text-text-muted">Total</p>
                <p className="text-lg font-bold text-text-primary tabular-nums">
                  {formatPrice(portfolio.currentValue + cash, { compact: true })}
                </p>
              </div>
            </div>
          </div>
          <div className="mt-4 space-y-2">
            {allocation.slice(0, 5).map(item => (
              <div key={item.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="text-text-secondary">{item.name}</span>
                </div>
                <span className="font-medium text-text-primary tabular-nums">{formatPrice(item.value, { compact: true })}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Holdings preview */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-text-primary">Top Holdings</h2>
          <a href="/portfolio" className="text-sm text-accent-600 dark:text-accent-400 hover:underline">View all</a>
        </div>
        {holdings.length === 0 ? (
          <div className="text-center py-8 text-text-muted">
            <Activity className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No holdings yet. Start trading to build your portfolio.</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="table">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th>Qty</th>
                  <th>Avg Buy</th>
                  <th>LTP</th>
                  <th>Unrealized P&L</th>
                </tr>
              </thead>
              <tbody>
                {holdings.slice(0, 5).map(h => {
                  const price = marketPrices[h.symbol] || h.avgPrice
                  const pnl = (price - h.avgPrice) * h.quantity
                  return (
                    <tr key={h.symbol}>
                      <td className="font-medium">{h.symbol.replace('.NS', '')}</td>
                      <td className="tabular-nums">{h.quantity}</td>
                      <td className="tabular-nums">{formatPrice(h.avgPrice)}</td>
                      <td className="tabular-nums">{formatPrice(price)}</td>
                      <td className={`tabular-nums ${getPnLColor(pnl)}`}>{formatPrice(pnl)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reset confirmation modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-surface-900 rounded-xl p-6 max-w-md w-full"
          >
            <h3 className="text-lg font-semibold text-text-primary mb-2">Reset Demo Wallet?</h3>
            <p className="text-text-secondary mb-6">
              This will clear all holdings, orders, trades, and reset cash to ₹1,00,000. This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setShowResetConfirm(false)} className="btn-secondary">
                Cancel
              </button>
              <button
                onClick={() => { resetWallet(); setShowResetConfirm(false); toast.success('Wallet reset successfully') }}
                className="btn-danger"
              >
                Reset
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  )
}

function KPICard({ title, value, change, icon, color }) {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
    purple: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
    green: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
    red: 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400',
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-text-muted">{title}</span>
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>{icon}</div>
      </div>
      <p className="text-2xl font-bold text-text-primary tabular-nums">{value}</p>
      {change !== undefined && (
        <div className={`flex items-center gap-1 mt-1 text-sm ${change >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
          {change >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
          <span className="tabular-nums">{change >= 0 ? '+' : ''}{change.toFixed(2)}%</span>
        </div>
      )}
    </motion.div>
  )
}