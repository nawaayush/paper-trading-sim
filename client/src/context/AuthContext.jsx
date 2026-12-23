import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { api } from '../services/api'

const AuthContext = createContext(null)

const DEMO_USER = {
  id: 'demo-user',
  name: 'Demo User',
  email: 'demo@papertrading.app',
  avatar: null,
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [initialized, setInitialized] = useState(false)

  useEffect(() => {
    const initAuth = async () => {
      const stored = localStorage.getItem('pt_user')
      if (stored) {
        try {
          const parsed = JSON.parse(stored)
          setUser(parsed)
        } catch {
          localStorage.removeItem('pt_user')
        }
      } else {
        // Auto-login as demo user
        setUser(DEMO_USER)
        localStorage.setItem('pt_user', JSON.stringify(DEMO_USER))
      }
      setLoading(false)
      setInitialized(true)
    }
    initAuth()
  }, [])

  const login = useCallback(async (email, password) => {
    // In a real app, this would call the backend
    // For demo, we just use the demo user
    const user = { ...DEMO_USER, email }
    setUser(user)
    localStorage.setItem('pt_user', JSON.stringify(user))
    return user
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    localStorage.removeItem('pt_user')
  }, [])

  const updateProfile = useCallback((updates) => {
    const updated = { ...user, ...updates }
    setUser(updated)
    localStorage.setItem('pt_user', JSON.stringify(updated))
  }, [user])

  const value = {
    user,
    loading,
    initialized,
    login,
    logout,
    updateProfile,
    isAuthenticated: !!user,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}