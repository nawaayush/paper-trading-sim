import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AnimatePresence } from 'framer-motion'
import App from './App'
import { ThemeProvider } from './context/ThemeContext'
import { AuthProvider } from './context/AuthContext'
import { PortfolioProvider } from './context/PortfolioContext'
import { MarketProvider } from './context/MarketContext'
import { FinanceProvider } from './context/FinanceContext'
import { AudioProvider } from './context/AudioContext'
import { ShortcutsProvider } from './context/ShortcutsContext'
import './styles/globals.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <AudioProvider>
            <MarketProvider>
              <PortfolioProvider>
                <FinanceProvider>
                  <ShortcutsProvider>
                    <AnimatePresence mode="wait">
                      <App />
                    </AnimatePresence>
                    <Toaster
                      position="bottom-right"
                      toastOptions={{
                        duration: 4000,
                        style: {
                          background: 'var(--toast-bg)',
                          color: 'var(--toast-color)',
                          border: '1px solid var(--toast-border)',
                          borderRadius: '12px',
                          padding: '14px 16px',
                          boxShadow: '0 12px 28px rgba(0, 0, 0, 0.08), 0 4px 8px rgba(0, 0, 0, 0.05)',
                          fontFamily: 'Inter, system-ui, sans-serif',
                        },
                        success: {
                          iconTheme: {
                            primary: '#10b981',
                            secondary: 'white',
                          },
                        },
                        error: {
                          iconTheme: {
                            primary: '#ef4444',
                            secondary: 'white',
                          },
                        },
                      }}
                    />
                  </ShortcutsProvider>
                </FinanceProvider>
              </PortfolioProvider>
            </MarketProvider>
          </AudioProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
)