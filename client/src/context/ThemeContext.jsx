import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'

const ThemeContext = createContext(null)

const ACCENTS = [
  { id: 'emerald', name: 'Emerald', preview: '#10b981' },
  { id: 'indigo', name: 'Indigo', preview: '#6366f1' },
  { id: 'amber', name: 'Amber', preview: '#f59e0b' },
  { id: 'rose', name: 'Rose', preview: '#f43f5e' },
]

const DENSITIES = [
  { id: 'compact', name: 'Compact', description: 'Tighter spacing' },
  { id: 'comfortable', name: 'Comfortable', description: 'Relaxed spacing' },
]

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('theme') || 'system'
    }
    return 'system'
  })

  const [accent, setAccent] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('accent') || 'emerald'
    }
    return 'emerald'
  })

  const [density, setDensity] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('density') || 'comfortable'
    }
    return 'comfortable'
  })

  const [resolvedTheme, setResolvedTheme] = useState('light')

  // Resolve system theme
  useEffect(() => {
    const root = document.documentElement

    const updateResolvedTheme = () => {
      let resolved = theme
      if (theme === 'system') {
        resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
      }
      setResolvedTheme(resolved)
      root.classList.toggle('dark', resolved === 'dark')
    }

    updateResolvedTheme()

    if (theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      mediaQuery.addEventListener('change', updateResolvedTheme)
      return () => mediaQuery.removeEventListener('change', updateResolvedTheme)
    }
  }, [theme])

  // Apply accent
  useEffect(() => {
    const root = document.documentElement
    root.dataset.accent = accent
    localStorage.setItem('accent', accent)
  }, [accent])

  // Apply density
  useEffect(() => {
    const root = document.documentElement
    root.dataset.density = density
    localStorage.setItem('density', density)
  }, [density])

  // Persist theme
  useEffect(() => {
    localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme(prev => {
      if (prev === 'light') return 'dark'
      if (prev === 'dark') return 'system'
      return 'light'
    })
  }, [])

  const setThemeDirect = useCallback((newTheme) => {
    setTheme(newTheme)
  }, [])

  const cycleAccent = useCallback(() => {
    setAccent(prev => {
      const idx = ACCENTS.findIndex(a => a.id === prev)
      return ACCENTS[(idx + 1) % ACCENTS.length].id
    })
  }, [])

  const cycleDensity = useCallback(() => {
    setDensity(prev => {
      const idx = DENSITIES.findIndex(d => d.id === prev)
      return DENSITIES[(idx + 1) % DENSITIES.length].id
    })
  }, [])

  const value = {
    theme,
    resolvedTheme,
    accent,
    density,
    accents: ACCENTS,
    densities: DENSITIES,
    toggleTheme,
    setTheme: setThemeDirect,
    setAccent,
    setDensity,
    cycleAccent,
    cycleDensity,
  }

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}