import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Briefcase,
  History as HistoryIcon,
  Clock,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Filter,
  Search
} from 'lucide-react';
import { toast } from 'react-hot-toast';

const formatPrice = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2
}).format(value);

const formatPercent = (value) => `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;

export const Portfolio = () => {
  const [activeTab, setActiveTab] = useState('holdings');
  const [data, setData] = useState({ holdings: [], orders: [], trades: [], summary: null });
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [holdingsRes, ordersRes, tradesRes, summaryRes] = await Promise.all([
        fetch('/api/portfolio/holdings'),
        fetch('/api/portfolio/orders'),
        fetch('/api/portfolio/trades'),
        fetch('/api/portfolio/summary')
      ]);

      const [holdings, orders, trades, summary] = await Promise.all([
        holdingsRes.json(),
        ordersRes.json(),
        tradesRes.json(),
        summaryRes.json()
      ]);

      setData({
        holdings: holdings.data || [],
        orders: orders.data || [],
        trades: trades.data || [],
        summary: summary.data || null
      });
    } catch (err) {
      console.error('Failed to fetch portfolio data:', err);
      toast.error('Failed to load portfolio');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000); // Update every 10s
    return () => clearInterval(interval);
  }, []);

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4 } }
  };

  return (
    <div className="space-y-6">
      {/* Performance Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card bg-gradient-to-br from-accent-600 to-accent-800 text-white border-none">
          <p className="text-white/70 text-sm font-medium uppercase tracking-wider mb-1">Total Value</p>
          <p className="text-3xl font-bold tabular-nums">
            {formatPrice((data.summary?.cash || 0) + data.holdings.reduce((acc, h) => acc + h.quantity * h.avg_price, 0))}
          </p>
          <div className="mt-4 flex items-center gap-2 text-white/90 text-sm">
            <span className="bg-white/20 px-2 py-0.5 rounded flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              +2.4%
            </span>
            <span>vs yesterday</span>
          </div>
        </div>

        <div className="card">
          <p className="text-muted text-sm font-medium uppercase tracking-wider mb-1">Realized P&L</p>
          <p className={`text-3xl font-bold tabular-nums ${data.summary?.realized_pnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {formatPrice(data.summary?.realized_pnl || 0)}
          </p>
          <p className="text-muted text-sm mt-4">Closed positions profit/loss</p>
        </div>

        <div className="card">
          <p className="text-muted text-sm font-medium uppercase tracking-wider mb-1">Available Cash</p>
          <p className="text-3xl font-bold text-primary tabular-nums">
            {formatPrice(data.summary?.cash || 0)}
          </p>
          <p className="text-muted text-sm mt-4">Buying power for new orders</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-surface-200 dark:border-surface-800">
        {[
          { id: 'holdings', label: 'Holdings', icon: Briefcase },
          { id: 'orders', label: 'Orders', icon: Clock },
          { id: 'trades', label: 'Trade History', icon: HistoryIcon }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-6 py-4 text-sm font-medium transition-all relative ${
              activeTab === tab.id ? 'text-accent-500' : 'text-muted hover:text-primary'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
            {activeTab === tab.id && (
              <motion.div
                layoutId="activeTab"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent-500"
              />
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <motion.div
        key={activeTab}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="card p-0 overflow-hidden"
      >
        {activeTab === 'holdings' && (
          <div className="table-container border-none rounded-none">
            <table className="table">
              <thead>
                <tr>
                  <th>Instrument</th>
                  <th>Qty</th>
                  <th>Avg. Cost</th>
                  <th>LTP</th>
                  <th>Cur. Value</th>
                  <th>P&L</th>
                  <th>Net Chg.</th>
                </tr>
              </thead>
              <tbody>
                {data.holdings.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-12 text-muted">No open holdings</td>
                  </tr>
                ) : (
                  data.holdings.map((h) => (
                    <tr key={h.id}>
                      <td>
                        <div className="font-bold text-primary">{h.symbol}</div>
                        <div className="text-xs text-muted">{h.name}</div>
                      </td>
                      <td className="tabular-nums font-medium">{h.quantity}</td>
                      <td className="tabular-nums">{formatPrice(h.avg_price)}</td>
                      <td className="tabular-nums">{formatPrice(h.avg_price * 1.02)}</td> {/* Mock LTP */}
                      <td className="tabular-nums font-medium">{formatPrice(h.quantity * h.avg_price * 1.02)}</td>
                      <td className="tabular-nums font-bold text-green-500">
                        {formatPrice(h.quantity * h.avg_price * 0.02)}
                      </td>
                      <td>
                        <span className="badge-success">+2.00%</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="table-container border-none rounded-none">
            <table className="table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Type</th>
                  <th>Instrument</th>
                  <th>Side</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-12 text-muted">No order history</td>
                  </tr>
                ) : (
                  data.orders.map((o) => (
                    <tr key={o.id}>
                      <td className="text-xs text-muted">
                        {new Date(o.created_at).toLocaleString()}
                      </td>
                      <td>
                        <span className="px-2 py-0.5 rounded bg-surface-200 dark:bg-surface-800 text-xs font-medium">
                          {o.type}
                        </span>
                      </td>
                      <td className="font-bold text-primary">{o.symbol}</td>
                      <td>
                        <span className={o.side === 'BUY' ? 'text-green-500 font-bold' : 'text-red-500 font-bold'}>
                          {o.side}
                        </span>
                      </td>
                      <td className="tabular-nums">{o.quantity}</td>
                      <td className="tabular-nums">{formatPrice(o.price)}</td>
                      <td>
                        <span className={`badge ${
                          o.status === 'EXECUTED' ? 'badge-success' :
                          o.status === 'CANCELLED' ? 'badge-neutral' : 'badge-info'
                        }`}>
                          {o.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'trades' && (
          <div className="table-container border-none rounded-none">
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Instrument</th>
                  <th>Side</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Turnover</th>
                  <th>Fees</th>
                </tr>
              </thead>
              <tbody>
                {data.trades.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="text-center py-12 text-muted">No trade history</td>
                  </tr>
                ) : (
                  data.trades.map((t) => (
                    <tr key={t.id}>
                      <td className="text-xs text-muted">
                        {new Date(t.created_at).toLocaleDateString()}
                      </td>
                      <td className="font-bold text-primary">{t.symbol}</td>
                      <td>
                        <span className={t.side === 'BUY' ? 'text-green-500 font-bold' : 'text-red-500 font-bold'}>
                          {t.side}
                        </span>
                      </td>
                      <td className="tabular-nums">{t.quantity}</td>
                      <td className="tabular-nums">{formatPrice(t.price)}</td>
                      <td className="tabular-nums">{formatPrice(t.quantity * t.price)}</td>
                      <td className="tabular-nums text-muted">{formatPrice(t.fees)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default Portfolio;
