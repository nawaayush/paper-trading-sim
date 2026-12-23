/**
 * API Service - Client-side API wrapper
 * In production, this would call the backend. For now, it's a mock that simulates API calls.
 */

const BASE_URL = '/api'

// Simulated network delay
const delay = (ms = 300) => new Promise(resolve => setTimeout(resolve, ms))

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
    // In development, simulate API calls
    await delay()

    // Mock responses based on endpoint
    if (endpoint === '/market/quotes') {
      return { success: true, data: {} }
    }

    if (endpoint === '/portfolio/summary') {
      return { success: true, data: {} }
    }

    if (endpoint === '/finance/summary') {
      return { success: true, data: {} }
    }

    return { success: true, data: null }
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