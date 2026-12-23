import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  TrendingUp,
  TrendingDown,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Minus,
  Activity,
  History,
  Info,
  ShoppingCart
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { toast } from 'react-hot-toast';

// Formatters
const formatPrice = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2
}).format(value);

const formatPercent = (value) => `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;

export const Market = () => {
  const [stocks, setStocks] = useState([]);
  const [selectedStock, setSelectedStock] = useState(null);
  const [history, setHistory] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [showOrderPanel, setShowOrderPanel] = useState(false);
  const [orderQuantity, setOrderQuantity] = useState(1);
  const [orderSide, setOrderSide] = useState('BUY');

  // Fetch all stocks
  useEffect(() => {
    const fetchStocks = async () => {
      try {
        const res = await fetch('/api/market/stocks');
        const json = await res.json();
        if (json.success) {
          setStocks(json.data);
          if (!selectedStock && json.data.length > 0) {
            setSelectedStock(json.data[0]);
          }
        }
      } catch (err) {
        console.error('Failed to fetch stocks:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchStocks();
    const interval = setInterval(fetchStocks, 4000);
    return () => clearInterval(interval);
  }, [selectedStock]);

  // Fetch stock history when selection changes
  useEffect(() => {
    if (selectedStock) {
      const fetchHistory = async () => {
        try {
          const res = await fetch(`/api/market/history/${selectedStock.symbol}?timeframe=1D`);
          const json = await res.json();
          if (json.success) {
            setHistory(json.data);
          }
        } catch (err) {
          console.error('Failed to fetch history:', err);
        }
      };
      fetchHistory();
    }
  }, [selectedStock]);

  const filteredStocks = useMemo(() => {
    return stocks.filter(s =>
      s.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [stocks, searchQuery]);

  const handlePlaceOrder = async () => {
    if (!selectedStock) return;

    const promise = fetch('/api/portfolio/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        symbol: selectedStock.symbol,
        name: selectedStock.name,
        side: orderSide,
        type: 'MARKET',
        quantity: parseInt(orderQuantity),
        price: selectedStock.price
      })
    });

    toast.promise(promise, {
      loading: 'Placing order...',
      success: (res) => {
        if (!res.ok) throw new Error('Order failed');
        setShowOrderPanel(false);
        setOrderQuantity(1);
        return `${orderSide === 'BUY' ? 'Bought' : 'Sold'} ${orderQuantity} shares of ${selectedStock.symbol}`;
      },
      error: (err) => `Order failed: ${err.message}`
    });
  };

  if (loading && stocks.length === 0) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-8rem)]">
        <Activity className="w-8 h-8 text-accent-500 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-8rem)]">
      {/* Stock List Panel */}
      <div className="lg:col-span-4 flex flex-col gap-4 overflow-hidden">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input
            type="text"
            placeholder="Search stocks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field pl-10"
          />
        </div>

        <div className="flex-1 overflow-y-auto pr-2 space-y-2">
          {filteredStocks.map((stock) => (
            <motion.button
              key={stock.symbol}
              layout
              onClick={() => setSelectedStock(stock)}
              className={`w-full p-4 rounded-xl border transition-all text-left ${
                selectedStock?.symbol === stock.symbol
                  ? 'bg-accent-500/10 border-accent-500/30'
                  : 'bg-surface-100/50 dark:bg-surface-800/50 border-surface-200 dark:border-surface-700 hover:border-surface-300 dark:hover:border-surface-600'
              }`}
            >
              <div className="flex justify-between items-start mb-1">
                <div>
                  <h3 className="font-bold text-primary">{stock.symbol}</h3>
                  <p className="text-xs text-muted truncate max-w-[150px]">{stock.name}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-primary tabular-nums">{formatPrice(stock.price)}</p>
                  <p className={`text-xs font-medium tabular-nums ${stock.change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {formatPercent(stock.changePercent)}
                  </p>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Detail Panel */}
      <div className="lg:col-span-8 flex flex-col gap-6 overflow-hidden">
        {selectedStock && (
          <>
            <div className="card h-full flex flex-col">
              {/* Header */}
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h1 className="text-2xl font-bold text-primary flex items-center gap-2">
                    {selectedStock.name}
                    <span className="text-sm font-normal text-muted px-2 py-0.5 bg-surface-200 dark:bg-surface-700 rounded-md">
                      {selectedStock.symbol}
                    </span>
                  </h1>
                  <p className="text-muted text-sm">{selectedStock.sector}</p>
                </div>
                <div className="flex gap-3">
                  <button
                    onClick={() => { setOrderSide('BUY'); setShowOrderPanel(true); }}
                    className="btn-primary bg-green-600 hover:bg-green-700"
                  >
                    Buy
                  </button>
                  <button
                    onClick={() => { setOrderSide('SELL'); setShowOrderPanel(true); }}
                    className="btn-primary bg-red-600 hover:bg-red-700"
                  >
                    Sell
                  </button>
                </div>
              </div>

              {/* Price Strip */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <div>
                  <p className="text-xs text-muted uppercase tracking-wider mb-1">Current Price</p>
                  <p className="text-2xl font-bold text-primary tabular-nums">{formatPrice(selectedStock.price)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted uppercase tracking-wider mb-1">Change</p>
                  <p className={`text-2xl font-bold tabular-nums ${selectedStock.change >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {formatPercent(selectedStock.changePercent)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted uppercase tracking-wider mb-1">High (24h)</p>
                  <p className="text-2xl font-bold text-primary tabular-nums">{formatPrice(selectedStock.high)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted uppercase tracking-wider mb-1">Low (24h)</p>
                  <p className="text-2xl font-bold text-primary tabular-nums">{formatPrice(selectedStock.low)}</p>
                </div>
              </div>

              {/* Chart */}
              <div className="flex-1 min-h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={history}>
                    <defs>
                      <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--accent-500)" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="var(--accent-500)" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--surface-200)" />
                    <XAxis
                      dataKey="time"
                      hide
                    />
                    <YAxis
                      domain={['auto', 'auto']}
                      orientation="right"
                      tick={{ fontSize: 12, fill: 'var(--text-muted)' }}
                      tickFormatter={(val) => `₹${val}`}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--surface-800)',
                        border: 'none',
                        borderRadius: '8px',
                        color: '#fff'
                      }}
                      itemStyle={{ color: 'var(--accent-400)' }}
                      labelStyle={{ color: 'var(--text-muted)' }}
                      labelFormatter={(label) => new Date(label).toLocaleTimeString()}
                    />
                    <Area
                      type="monotone"
                      dataKey="close"
                      stroke="var(--accent-500)"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorPrice)"
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Order Modal */}
      <AnimatePresence>
        {showOrderPanel && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="card w-full max-w-md bg-surface-100 dark:bg-surface-900 border-surface-200 dark:border-surface-700"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-primary">Place Order</h2>
                <button onClick={() => setShowOrderPanel(false)} className="text-muted hover:text-primary">
                  <Plus className="w-6 h-6 rotate-45" />
                </button>
              </div>

              <div className="space-y-6">
                <div className="flex items-center justify-between p-4 bg-surface-200 dark:bg-surface-800 rounded-xl">
                  <div>
                    <p className="text-sm font-bold text-primary">{selectedStock.symbol}</p>
                    <p className="text-xs text-muted">{selectedStock.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-primary tabular-nums">{formatPrice(selectedStock.price)}</p>
                    <p className="text-xs text-muted">Market Price</p>
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => setOrderSide('BUY')}
                    className={`flex-1 py-3 rounded-lg font-bold transition-all ${
                      orderSide === 'BUY' ? 'bg-green-600 text-white' : 'bg-surface-200 dark:bg-surface-800 text-muted'
                    }`}
                  >
                    Buy
                  </button>
                  <button
                    onClick={() => setOrderSide('SELL')}
                    className={`flex-1 py-3 rounded-lg font-bold transition-all ${
                      orderSide === 'SELL' ? 'bg-red-600 text-white' : 'bg-surface-200 dark:bg-surface-800 text-muted'
                    }`}
                  >
                    Sell
                  </button>
                </div>

                <div>
                  <label className="text-sm font-medium text-muted mb-2 block">Quantity</label>
                  <div className="flex items-center gap-4">
                    <button
                      onClick={() => setOrderQuantity(Math.max(1, orderQuantity - 1))}
                      className="p-3 rounded-lg bg-surface-200 dark:bg-surface-800 hover:bg-surface-300 dark:hover:bg-surface-700"
                    >
                      <Minus className="w-5 h-5" />
                    </button>
                    <input
                      type="number"
                      value={orderQuantity}
                      onChange={(e) => setOrderQuantity(parseInt(e.target.value) || 1)}
                      className="input-field text-center font-bold text-lg"
                    />
                    <button
                      onClick={() => setOrderQuantity(orderQuantity + 1)}
                      className="p-3 rounded-lg bg-surface-200 dark:bg-surface-800 hover:bg-surface-300 dark:hover:bg-surface-700"
                    >
                      <Plus className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="border-t border-surface-200 dark:border-surface-700 pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted">Estimated Total</span>
                    <span className="text-primary font-bold tabular-nums">{formatPrice(selectedStock.price * orderQuantity)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted">Incl. Fees (~0.12%)</span>
                    <span className="text-muted tabular-nums">{formatPrice(selectedStock.price * orderQuantity * 0.0012)}</span>
                  </div>
                </div>

                <button
                  onClick={handlePlaceOrder}
                  className={`w-full py-4 rounded-xl font-bold text-lg shadow-lg transition-all active:scale-95 ${
                    orderSide === 'BUY' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
                  } text-white`}
                >
                  Confirm {orderSide === 'BUY' ? 'Purchase' : 'Sale'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Market;
