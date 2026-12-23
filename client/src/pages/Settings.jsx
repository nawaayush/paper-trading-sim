import React from 'react';
import { motion } from 'framer-motion';
import {
  User,
  Bell,
  Shield,
  Monitor,
  Volume2,
  Database,
  Github,
  Info,
  LogOut
} from 'lucide-react';

export const Settings = () => {
  const sections = [
    {
      title: 'Profile',
      icon: User,
      items: [
        { label: 'Display Name', value: 'Demo User' },
        { label: 'Email Address', value: 'demo@papertrading.app' },
        { label: 'Experience Level', value: 'Intermediate' }
      ]
    },
    {
      title: 'App Preferences',
      icon: Monitor,
      items: [
        { label: 'Theme Mode', value: 'System Default' },
        { label: 'Chart Precision', value: '2 Decimal Places' },
        { label: 'UI Density', value: 'Comfortable' }
      ]
    },
    {
      title: 'Security',
      icon: Shield,
      items: [
        { label: 'Two-Factor Auth', value: 'Disabled', action: 'Enable' },
        { label: 'API Access', value: 'Active', action: 'Manage' }
      ]
    }
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-primary">Settings</h1>
        <p className="text-muted">Manage your account and platform preferences</p>
      </div>

      <div className="space-y-6">
        {sections.map((section, idx) => (
          <motion.div
            key={section.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="card p-0 overflow-hidden"
          >
            <div className="p-6 border-b border-surface-200 dark:border-surface-800 flex items-center gap-3">
              <div className="p-2 bg-surface-200 dark:bg-surface-800 rounded-lg text-accent-500">
                <section.icon className="w-5 h-5" />
              </div>
              <h2 className="font-bold text-primary">{section.title}</h2>
            </div>
            <div className="divide-y divide-surface-200 dark:divide-surface-800">
              {section.items.map((item) => (
                <div key={item.label} className="p-6 flex justify-between items-center hover:bg-surface-100/50 dark:hover:bg-surface-900/50 transition-colors">
                  <div>
                    <p className="text-sm font-medium text-muted">{item.label}</p>
                    <p className="text-primary font-bold mt-1">{item.value}</p>
                  </div>
                  {item.action ? (
                    <button className="btn-secondary text-xs">{item.action}</button>
                  ) : (
                    <button className="btn-ghost text-xs">Edit</button>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        ))}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="flex gap-4"
        >
          <button className="flex-1 btn-secondary text-red-500 border-red-500/20 hover:bg-red-500/10">
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
          <button className="flex-1 btn-secondary">
            <Database className="w-4 h-4" />
            Export Data (JSON)
          </button>
        </motion.div>

        <div className="text-center pt-8">
          <p className="text-xs text-muted">
            PaperTrade Simulator v1.0.0 • Built with Love for Traders
          </p>
        </div>
      </div>
    </div>
  );
};

export default Settings;
