import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { v4 as uuidv4 } from 'uuid'

const FinanceContext = createContext(null)

const EXPENSE_CATEGORIES = [
  { id: 'food', name: 'Food & Dining', icon: 'utensils', color: '#ef4444' },
  { id: 'travel', name: 'Travel', icon: 'car', color: '#f59e0b' },
  { id: 'rent', name: 'Rent & Utilities', icon: 'home', color: '#3b82f6' },
  { id: 'bills', name: 'Bills & Subscriptions', icon: 'credit-card', color: '#8b5cf6' },
  { id: 'shopping', name: 'Shopping', icon: 'shopping-bag', color: '#ec4899' },
  { id: 'health', name: 'Health & Fitness', icon: 'heart-pulse', color: '#10b981' },
  { id: 'education', name: 'Education', icon: 'book-open', color: '#06b6d4' },
  { id: 'other', name: 'Other', icon: 'more-horizontal', color: '#6b7280' },
]

const INCOME_CATEGORIES = [
  { id: 'salary', name: 'Salary', icon: 'briefcase', color: '#10b981' },
  { id: 'freelance', name: 'Freelance', icon: 'laptop', color: '#3b82f6' },
  { id: 'investments', name: 'Investments', icon: 'trending-up', color: '#8b5cf6' },
  { id: 'gifts', name: 'Gifts', icon: 'gift', color: '#ec4899' },
  { id: 'other', name: 'Other', icon: 'plus-circle', color: '#6b7280' },
]

export function FinanceProvider({ children }) {
  const [income, setIncome] = useState(() => {
    const stored = localStorage.getItem('pt_income')
    return stored ? JSON.parse(stored) : []
  })
  const [expenses, setExpenses] = useState(() => {
    const stored = localStorage.getItem('pt_expenses')
    return stored ? JSON.parse(stored) : []
  })
  const [budgets, setBudgets] = useState(() => {
    const stored = localStorage.getItem('pt_budgets')
    return stored ? JSON.parse(stored) : {}
  })
  const [monthlyIncomeTarget, setMonthlyIncomeTarget] = useState(() => {
    const stored = localStorage.getItem('pt_monthly_income_target')
    return stored ? parseFloat(stored) : 50000
  })

  // Persist
  useEffect(() => { localStorage.setItem('pt_income', JSON.stringify(income)) }, [income])
  useEffect(() => { localStorage.setItem('pt_expenses', JSON.stringify(expenses)) }, [expenses])
  useEffect(() => { localStorage.setItem('pt_budgets', JSON.stringify(budgets)) }, [budgets])
  useEffect(() => { localStorage.setItem('pt_monthly_income_target', monthlyIncomeTarget.toString()) }, [monthlyIncomeTarget])

  const addIncome = useCallback((entry) => {
    const newEntry = {
      id: uuidv4(),
      ...entry,
      date: entry.date || new Date().toISOString().split('T')[0],
      timestamp: new Date().toISOString(),
    }
    setIncome(prev => [newEntry, ...prev])
    return newEntry
  }, [])

  const addExpense = useCallback((entry) => {
    const newEntry = {
      id: uuidv4(),
      ...entry,
      date: entry.date || new Date().toISOString().split('T')[0],
      timestamp: new Date().toISOString(),
    }
    setExpenses(prev => [newEntry, ...prev])
    return newEntry
  }, [])

  const deleteIncome = useCallback((id) => {
    setIncome(prev => prev.filter(i => i.id !== id))
  }, [])

  const deleteExpense = useCallback((id) => {
    setExpenses(prev => prev.filter(e => e.id !== id))
  }, [])

  const setBudget = useCallback((category, amount) => {
    setBudgets(prev => ({ ...prev, [category]: amount }))
  }, [])

  const getMonthlySummary = useCallback((year, month) => {
    const start = new Date(year, month, 1)
    const end = new Date(year, month + 1, 0, 23, 59, 59)

    const monthIncome = income
      .filter(i => new Date(i.date) >= start && new Date(i.date) <= end)
      .reduce((sum, i) => sum + i.amount, 0)

    const monthExpenses = expenses
      .filter(e => new Date(e.date) >= start && new Date(e.date) <= end)
      .reduce((sum, e) => sum + e.amount, 0)

    const byCategory = {}
    expenses
      .filter(e => new Date(e.date) >= start && new Date(e.date) <= end)
      .forEach(e => {
        byCategory[e.category] = (byCategory[e.category] || 0) + e.amount
      })

    const savings = monthIncome - monthExpenses
    const savingsRate = monthIncome > 0 ? (savings / monthIncome) * 100 : 0

    return {
      income: monthIncome,
      expenses: monthExpenses,
      savings,
      savingsRate: Number(savingsRate.toFixed(1)),
      byCategory,
      budgetStatus: Object.entries(budgets).map(([cat, budget]) => ({
        category: cat,
        budget,
        spent: byCategory[cat] || 0,
        remaining: budget - (byCategory[cat] || 0),
        percent: budget > 0 ? ((byCategory[cat] || 0) / budget) * 100 : 0,
      })),
    }
  }, [income, expenses, budgets])

  const getYearlySummary = useCallback((year) => {
    const months = []
    for (let m = 0; m < 12; m++) {
      months.push(getMonthlySummary(year, m))
    }
    return months
  }, [getMonthlySummary])

  const getCategoryBreakdown = useCallback((year, month, type = 'expense') => {
    const start = new Date(year, month, 1)
    const end = new Date(year, month + 1, 0, 23, 59, 59)

    const data = type === 'expense' ? expenses : income
    const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES

    return categories.map(cat => {
      const total = data
        .filter(e => e.category === cat.id && new Date(e.date) >= start && new Date(e.date) <= end)
        .reduce((sum, e) => sum + e.amount, 0)
      return { ...cat, total }
    }).filter(c => c.total > 0)
  }, [expenses, income])

  const getRecentTransactions = useCallback((limit = 10) => {
    const all = [
      ...income.map(i => ({ ...i, type: 'income' })),
      ...expenses.map(e => ({ ...e, type: 'expense' })),
    ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    return all.slice(0, limit)
  }, [income, expenses])

  const exportToCSV = useCallback((type) => {
    const data = type === 'income' ? income : expenses
    const headers = ['Date', 'Category', 'Amount', 'Description']
    const rows = data.map(d => [d.date, d.category, d.amount, d.description || ''])
    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${type}_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }, [income, expenses])

  const value = {
    income,
    expenses,
    budgets,
    monthlyIncomeTarget,
    expenseCategories: EXPENSE_CATEGORIES,
    incomeCategories: INCOME_CATEGORIES,
    addIncome,
    addExpense,
    deleteIncome,
    deleteExpense,
    setBudget,
    setMonthlyIncomeTarget,
    getMonthlySummary,
    getYearlySummary,
    getCategoryBreakdown,
    getRecentTransactions,
    exportToCSV,
  }

  return (
    <FinanceContext.Provider value={value}>
      {children}
    </FinanceContext.Provider>
  )
}

export function useFinance() {
  const context = useContext(FinanceContext)
  if (!context) {
    throw new Error('useFinance must be used within a FinanceProvider')
  }
  return context
}