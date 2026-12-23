import React, { createContext, useContext, useEffect, useCallback, useRef } from 'react'

const ShortcutsContext = createContext(null)

export function ShortcutsProvider({ children }) {
  const shortcutsRef = useRef(new Map())
  const inputFocusedRef = useRef(false)

  const register = useCallback((key, handler, options = {}) => {
    const { ctrl = false, shift = false, alt = false, preventDefault = true, global = false } = options
    const combo = [ctrl && 'Control', shift && 'Shift', alt && 'Alt', key.toUpperCase()].filter(Boolean).join('+')
    shortcutsRef.current.set(combo, { handler, preventDefault, global })
  }, [])

  const unregister = useCallback((key, options = {}) => {
    const { ctrl = false, shift = false, alt = false } = options
    const combo = [ctrl && 'Control', shift && 'Shift', alt && 'Alt', key.toUpperCase()].filter(Boolean).join('+')
    shortcutsRef.current.delete(combo)
  }, [])

  useEffect(() => {
    const handleFocus = (e) => {
      inputFocusedRef.current = e.target.matches('input, textarea, select, [contenteditable="true"]')
    }

    const handleBlur = () => {
      inputFocusedRef.current = false
    }

    const handleKeyDown = (e) => {
      // Skip if typing in input (except for global shortcuts)
      if (inputFocusedRef.current) {
        const combo = [e.ctrlKey && 'Control', e.shiftKey && 'Shift', e.altKey && 'Alt', e.key.toUpperCase()].filter(Boolean).join('+')
        const shortcut = shortcutsRef.current.get(combo)
        if (shortcut && !shortcut.global) return
      }

      const combo = [e.ctrlKey && 'Control', e.shiftKey && 'Shift', e.altKey && 'Alt', e.key.toUpperCase()].filter(Boolean).join('+')
      const shortcut = shortcutsRef.current.get(combo)

      if (shortcut) {
        if (shortcut.preventDefault) e.preventDefault()
        shortcut.handler(e)
      }
    }

    document.addEventListener('focusin', handleFocus)
    document.addEventListener('focusout', handleBlur)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('focusin', handleFocus)
      document.removeEventListener('focusout', handleBlur)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const value = { register, unregister }

  return (
    <ShortcutsContext.Provider value={value}>
      {children}
    </ShortcutsContext.Provider>
  )
}

export function useShortcuts() {
  const context = useContext(ShortcutsContext)
  if (!context) {
    throw new Error('useShortcuts must be used within a ShortcutsProvider')
  }
  return context
}

// Hook for easy shortcut registration
export function useShortcut(key, handler, options = {}) {
  const { register, unregister } = useShortcuts()
  const handlerRef = useRef(handler)

  useEffect(() => {
    handlerRef.current = handler
  }, [handler])

  useEffect(() => {
    const wrappedHandler = (e) => handlerRef.current(e)
    register(key, wrappedHandler, options)
    return () => unregister(key, options)
  }, [key, register, unregister, options])
}