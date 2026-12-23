import React, { useState } from 'react'
import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard,
  TrendingUp,
  Briefcase,
  Wallet,
  Settings,
  Sun,
  Moon,
  Monitor,
  Palette,
  ChevronDown,
  Bell,
  Search,
  Menu,
  X,
} from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useAudio } from '../context/AudioContext'
import { useShortcuts } from '../context/ShortcutsContext'
import toast from 'react-hot-toast'

const NAV_ITEMS = [
  { path: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/market', icon: TrendingUp, label: 'Market' },
  { path: '/portfolio', icon: Briefcase, label: 'Portfolio' },
  { path: '/finance', icon: Wallet, label: 'Finance' },
  { path: '/settings', icon: Settings, label: 'Settings' },
]

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [themeMenuOpen, setThemeMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const { theme, resolvedTheme, accents, accent, setTheme, setAccent, cycleDensity } = useTheme()
  const { isPlaying, volume, presets, currentPreset, togglePlay, setVolume, setPreset } = useAudio()
  const location = useLocation()

  const accentColor = accents.find(a => a.id === accent)?.preview || '#10b981'

  const handleSearch = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      toast.success(`Searching for "${searchQuery}"...`)
      setSearchOpen(false)
      setSearchQuery('')
    }
  }

  return (
    <div className="min-h-screen bg-surface-50 dark:bg-surface-950 flex">
      {/* Mobile overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{ x: sidebarOpen ? 0 : '-100%' }}
        className="fixed top-0 left-0 z-50 h-full w-64 bg-white dark:bg-surface-900 border-r border-surface-200 dark:border-surface-800 lg:translate-x-0 lg:static"
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
      >
        <div className="h-full flex flex-col">
          {/* Logo */}
          <div className="p-6 border-b border-surface-200 dark:border-surface-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: accentColor }}>
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-text-primary dark:text-text-primary">PaperTrade</h1>
                <p className="text-xs text-text-muted">Simulator</p>
              </div>
            </div>
          </div>

          {/* Nav items */}
          <nav className="flex-1 p-4 space-y-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                    isActive
                      ? 'bg-accent-50 dark:bg-accent-900/20 text-accent-600 dark:text-accent-400 font-medium'
                      : 'text-text-secondary hover:bg-surface-100 dark:hover:bg-surface-800 hover:text-text-primary'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <item.icon className={`w-5 h-5 ${isActive ? 'text-accent-500' : ''}`} />
                    <span>{item.label}</span>
                    {isActive && (
                      <motion.div
                        layoutId="activeNav"
                        className="absolute left-0 w-1 h-6 bg-accent-500 rounded-r"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Audio Player */}
          <div className="p-4 border-t border-surface-200 dark:border-surface-800">
            <div className="bg-surface-100 dark:bg-surface-800 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-text-muted uppercase tracking-wider">Ambient</span>
                <button
                  onClick={togglePlay}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                    isPlaying ? 'bg-accent-500 text-white' : 'bg-surface-200 dark:bg-surface-700 text-text-secondary'
                  }`}
                >
                  {isPlaying ? (
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <rect x="6" y="4" width="4" height="16" />
                      <rect x="14" y="4" width="4" height="16" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                  )}
                </button>
              </div>

              <select
                value={currentPreset}
                onChange={(e) => setPreset(e.target.value)}
                className="w-full text-sm bg-white dark:bg-surface-700 border border-surface-300 dark:border-surface-600 rounded-lg px-3 py-2 text-text-primary"
              >
                {presets.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>

              <div className="mt-3 flex items-center gap-3">
                <svg className="w-4 h-4 text-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                </svg>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="flex-1 h-1.5 bg-surface-300 dark:bg-surface-600 rounded-full appearance-none cursor-pointer accent-accent-500"
                />
              </div>
            </div>
          </div>

          {/* User profile */}
          <div className="p-4 border-t border-surface-200 dark:border-surface-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-accent-400 to-accent-600 flex items-center justify-center text-white font-medium text-sm">
                D
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-text-primary truncate">Demo User</p>
                <p className="text-xs text-text-muted truncate">demo@papertrading.app</p>
              </div>
            </div>
          </div>
        </div>
      </motion.aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 glass border-b border-surface-200 dark:border-surface-800 px-4 lg:px-6 py-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Search */}
              <div className="relative hidden md:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
                <input
                  type="text"
                  placeholder="Search stocks, orders... (/)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={handleSearch}
                  className="w-64 pl-10 pr-4 py-2 bg-surface-100 dark:bg-surface-800 border border-surface-300 dark:border-surface-700 rounded-lg text-sm text-text-primary placeholder-text-muted focus:outline-none focus:ring-2 focus:ring-accent-500/20 focus:border-accent-500"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Theme switcher */}
              <div className="relative">
                <button
                  onClick={() => setThemeMenuOpen(!themeMenuOpen)}
                  className="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
                >
                  {resolvedTheme === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                </button>

                <AnimatePresence>
                  {themeMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 top-full mt-2 w-64 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-xl shadow-elevation-3 z-50 p-4"
                    >
                      <div className="space-y-4">
                        {/* Theme mode */}
                        <div>
                          <label className="text-xs font-medium text-text-muted uppercase tracking-wider mb-2 block">Theme</label>
                          <div className="grid grid-cols-3 gap-2">
                            {['light', 'dark', 'system'].map((t) => (
                              <button
                                key={t}
                                onClick={() => setTheme(t)}
                                className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                                  theme === t
                                    ? 'bg-accent-500 text-white'
                                    : 'bg-surface-100 dark:bg-surface-800 text-text-secondary hover:bg-surface-200 dark:hover:bg-surface-700'
                                }`}
                              >
                                {t === 'light' && <Sun className="w-4 h-4 mx-auto" />}
                                {t === 'dark' && <Moon className="w-4 h-4 mx-auto" />}
                                {t === 'system' && <Monitor className="w-4 h-4 mx-auto" />}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Accent color */}
                        <div>
                          <label className="text-xs font-medium text-text-muted uppercase tracking-wider mb-2 block">Accent</label>
                          <div className="flex gap-2">
                            {accents.map((a) => (
                              <button
                                key={a.id}
                                onClick={() => setAccent(a.id)}
                                className={`w-8 h-8 rounded-full transition-all ${
                                  accent === a.id ? 'ring-2 ring-offset-2 ring-accent-500 ring-offset-white dark:ring-offset-surface-900' : ''
                                }`}
                                style={{ backgroundColor: a.preview }}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Density */}
                        <div>
                          <label className="text-xs font-medium text-text-muted uppercase tracking-wider mb-2 block">Density</label>
                          <button
                            onClick={cycleDensity}
                            className="w-full px-3 py-2 bg-surface-100 dark:bg-surface-800 rounded-lg text-sm text-text-primary hover:bg-surface-200 dark:hover:bg-surface-700 transition-colors"
                          >
                            Toggle density
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Notifications */}
              <button className="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors relative">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
              </button>

              {/* Audio pill */}
              <button
                onClick={togglePlay}
                className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                  isPlaying
                    ? 'bg-accent-500/10 text-accent-600 dark:text-accent-400'
                    : 'bg-surface-100 dark:bg-surface-800 text-text-secondary'
                }`}
              >
                {isPlaying ? (
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <rect x="6" y="4" width="4" height="16" />
                    <rect x="14" y="4" width="4" height="16" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                )}
                <span>{isPlaying ? 'Playing' : 'Ambient'}</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="h-full"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}