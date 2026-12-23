import React from 'react'
import { motion } from 'framer-motion'

export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-surface-50 dark:bg-surface-950">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center gap-6"
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
          className="w-16 h-16 border-3 border-accent-500 border-t-transparent rounded-full"
        />
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-text-secondary font-medium"
        >
          Loading Paper Trading Simulator...
        </motion.p>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: '120px' }}
          transition={{ delay: 0.4, duration: 1, ease: 'easeInOut' }}
          className="h-1 bg-surface-200 dark:bg-surface-800 rounded-full overflow-hidden"
        >
          <motion.div
            animate={{ width: '100%' }}
            transition={{ duration: 1, ease: 'easeInOut' }}
            className="h-full bg-accent-500 rounded-full"
          />
        </motion.div>
      </motion.div>
    </div>
  )
}