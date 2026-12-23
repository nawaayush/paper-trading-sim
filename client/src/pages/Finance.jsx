import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Trash2,
  TrendingUp,
  TrendingDown,
  Wallet,
  ArrowUpCircle,
  ArrowDownCircle,
  Calendar,
  Filter,
  PieChart as PieChartIcon,
  Search,
  Download
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend
} from 'recharts';
import { toast } from 'react-hot-toast';

const formatPrice = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2
}).format(value);

const CATEGORIES = {
  INCOME: ['Salary', 'Freelance', 'Dividends', 'Gift', 'Other Income'],
  EXPENSE: ['Food', 'Rent', 'Transport', 'Entertainment', 'Shopping', 'Health', 'Investments', 'Other Expense']
};

export const Finance = () => {
  const [logs, setLogs] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [type, setType] = useState('EXPENSE');
  const [formData, setFormData] = useState({
    amount: '',
    category: CATEGORIES.EXPENSE[0],
    description: '',
    date: new Date().toISOString().split('T')[0]
  });

  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/finance/logs');
      const json = await res.json();
      if (json.success) {
        setLogs(json.data);
      }
    } catch (err) {
      console.error('Failed to fetch finance logs:', err);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const handleAddLog = async (e) => {
    e.preventDefault();
    const promise = fetch('/api/finance/logs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...formData,
        type,
        amount: parseFloat(formData.amount)
      })
    });

    toast.promise(promise, {
      loading: 'Adding transaction...',
      success: (res) => {
        if (!res.ok) throw new Error('Failed to add');
        setShowAddModal(false);
        fetchLogs();
        setFormData({
          amount: '',
          category: CATEGORIES.EXPENSE[0],
          description: '',
          date: new Date().toISOString().split('T')[0]
        });
        return 'Transaction added';
      },
      error: 'Error adding transaction'
    });
  };

  const handleDeleteLog = async (id) => {
    if (!confirm('Are you sure you want to delete this transaction?')) return;

    try {
      const res = await fetch(`/api/finance/logs/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('Deleted');
        fetchLogs();
      }
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  const stats = logs.reduce((acc, log) => {
    if (log.type === 'INCOME') acc.income += log.amount;
    else acc.expense += log.amount;
    return acc;
  }, { income: 0, expense: 0 });

  const chartData = Object.entries(
    logs.filter(l => l.type === 'EXPENSE').reduce((acc, l) => {
      acc[l.category] = (acc[l.category] || 0) + l.amount;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  const COLORS = ['#10b981', '#6366f1', '#f59e0b', '#ef4444', '#3b82f6', '#ec4899', '#8b5cf6', '#06b6d4'];

  return (
    <div className="space-y-6">
      {/* Finance Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-primary">Finance Tracker</h1>
          <p className="text-muted">Manage your real-world income and expenses</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" />
          Add Transaction
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-green-500/10 rounded-lg text-green-500">
              <ArrowUpCircle className="w-6 h-6" />
            </div>
          </div>
          <p className="text-muted text-sm font-medium uppercase tracking-wider mb-1">Total Income</p>
          <p className="text-2xl font-bold text-green-500 tabular-nums">{formatPrice(stats.income)}</p>
        </div>

        <div className="card">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-red-500/10 rounded-lg text-red-500">
              <ArrowDownCircle className="w-6 h-6" />
            </div>
          </div>
          <p className="text-muted text-sm font-medium uppercase tracking-wider mb-1">Total Expenses</p>
          <p className="text-2xl font-bold text-red-500 tabular-nums">{formatPrice(stats.expense)}</p>
        </div>

        <div className="card">
          <div className="flex justify-between items-start mb-4">
            <div className="p-2 bg-accent-500/10 rounded-lg text-accent-500">
              <Wallet className="w-6 h-6" />
            </div>
          </div>
          <p className="text-muted text-sm font-medium uppercase tracking-wider mb-1">Net Savings</p>
          <p className="text-2xl font-bold text-primary tabular-nums">{formatPrice(stats.income - stats.expense)}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Transaction History */}
        <div className="lg:col-span-8 space-y-4">
          <div className="card p-0 overflow-hidden">
            <div className="p-6 border-b border-surface-200 dark:border-surface-800 flex justify-between items-center">
              <h2 className="font-bold text-primary">Recent Transactions</h2>
              <button className="btn-ghost text-xs">View All</button>
            </div>
            <div className="table-container border-none rounded-none">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Category</th>
                    <th className="text-right">Amount</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {logs.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="text-center py-12 text-muted">No transactions found</td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id}>
                        <td className="text-xs text-muted">{log.date}</td>
                        <td className="font-medium text-primary">{log.description}</td>
                        <td>
                          <span className="badge-neutral">{log.category}</span>
                        </td>
                        <td className={`text-right font-bold tabular-nums ${log.type === 'INCOME' ? 'text-green-500' : 'text-red-500'}`}>
                          {log.type === 'INCOME' ? '+' : '-'}{formatPrice(log.amount)}
                        </td>
                        <td className="text-right">
                          <button
                            onClick={() => handleDeleteLog(log.id)}
                            className="p-1.5 text-muted hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Breakdown Chart */}
        <div className="lg:col-span-4">
          <div className="card h-full">
            <h2 className="font-bold text-primary mb-6">Expense Breakdown</h2>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--surface-800)',
                      border: 'none',
                      borderRadius: '8px',
                      color: '#fff'
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Add Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="card w-full max-w-md"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-primary">New Transaction</h2>
                <button onClick={() => setShowAddModal(false)} className="text-muted hover:text-primary">
                  <Plus className="w-6 h-6 rotate-45" />
                </button>
              </div>

              <form onSubmit={handleAddLog} className="space-y-4">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setType('EXPENSE'); setFormData({ ...formData, category: CATEGORIES.EXPENSE[0] }); }}
                    className={`flex-1 py-2 rounded-lg font-medium ${type === 'EXPENSE' ? 'bg-red-500 text-white' : 'bg-surface-200 dark:bg-surface-800 text-muted'}`}
                  >
                    Expense
                  </button>
                  <button
                    type="button"
                    onClick={() => { setType('INCOME'); setFormData({ ...formData, category: CATEGORIES.INCOME[0] }); }}
                    className={`flex-1 py-2 rounded-lg font-medium ${type === 'INCOME' ? 'bg-green-500 text-white' : 'bg-surface-200 dark:bg-surface-800 text-muted'}`}
                  >
                    Income
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-muted mb-1 block">Amount</label>
                    <input
                      type="number"
                      required
                      value={formData.amount}
                      onChange={e => setFormData({ ...formData, amount: e.target.value })}
                      className="input-field"
                      placeholder="0.00"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-muted mb-1 block">Category</label>
                    <select
                      value={formData.category}
                      onChange={e => setFormData({ ...formData, category: e.target.value })}
                      className="input-field"
                    >
                      {CATEGORIES[type].map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-muted mb-1 block">Description</label>
                    <input
                      type="text"
                      required
                      value={formData.description}
                      onChange={e => setFormData({ ...formData, description: e.target.value })}
                      className="input-field"
                      placeholder="Coffee, Salary, etc."
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium text-muted mb-1 block">Date</label>
                    <input
                      type="date"
                      required
                      value={formData.date}
                      onChange={e => setFormData({ ...formData, date: e.target.value })}
                      className="input-field"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full btn-primary py-3 mt-4"
                >
                  Save Transaction
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Finance;
