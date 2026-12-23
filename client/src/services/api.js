/**
 * API Service - Client-side API wrapper
 * Calls the backend API (Render in production, localhost in dev).
 */
const BASE_URL = import.meta.env.VITE_API_URL || 'https://paper-trading-backend.onrender.com/api'

class ApiError extends Error {
  constructor(message, status, data) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

async function request(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  }

  if (config.body && typeof config.body === 'object') {
    config.body = JSON.stringify(config.body)
  }

  try {
    const response = await fetch(url, config)
    const data = await response.json()

    if (!response.ok) {
      throw new ApiError(
        data?.error || data?.message || 'Request failed',
        response.status,
        data
      )
    }

    return data
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('Network error', 0, null)
  }
}

export const api = {
  // Market data
  market: {
    getQuotes: (symbols) => request('/market/quotes', { method: 'POST', body: { symbols } }),
    getHistory: (symbol, timeframe) => request(`/market/history/${symbol}?timeframe=${timeframe}`),
    search: (query) => request(`/market/search?q=${encodeURIComponent(query)}`),
  },

  // Portfolio
  portfolio: {
    getSummary: () => request('/portfolio/summary'),
    getHoldings: () => request('/portfolio/holdings'),
    getOrders: () => request('/portfolio/orders'),
    getTrades: () => request('/portfolio/trades'),
    placeOrder: (order) => request('/portfolio/orders', { method: 'POST', body: order }),
    cancelOrder: (id) => request(`/portfolio/orders/${id}`, { method: 'DELETE' }),
    reset: () => request('/portfolio/reset', { method: 'POST' }),
  },

  // Finance
  finance: {
    getSummary: (month, year) => request(`/finance/summary?month=${month}&year=${year}`),
    getIncome: () => request('/finance/income'),
    getExpenses: () => request('/finance/expenses'),
    addIncome: (data) => request('/finance/income', { method: 'POST', body: data }),
    addExpense: (data) => request('/finance/expenses', { method: 'POST', body: data }),
    deleteIncome: (id) => request(`/finance/income/${id}`, { method: 'DELETE' }),
    deleteExpense: (id) => request(`/finance/expenses/${id}`, { method: 'DELETE' }),
    setBudget: (category, amount) => request('/finance/budget', { method: 'POST', body: { category, amount } }),
    exportCSV: (type) => request(`/finance/export/${type}`),
  },

  // Auth
  auth: {
    login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
    register: (data) => request('/auth/register', { method: 'POST', body: data }),
    logout: () => request('/auth/logout', { method: 'POST' }),
    me: () => request('/auth/me'),
  },

  // Settings
  settings: {
    get: () => request('/settings'),
    update: (data) => request('/settings', { method: 'PATCH', body: data }),
  },
}

export { ApiError }