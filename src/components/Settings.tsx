import React from 'react';
import { motion } from 'motion/react';
import { Moon, Sun, Bell, Shield, Info, LogOut, ChevronRight, Globe, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface SettingsProps {
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  onBack: () => void;
}

export function Settings({ darkMode, setDarkMode, onBack }: SettingsProps) {
  const { user, logout } = useAuth();

  const sections = [
    {
      title: 'Appearance',
      items: [
        {
          id: 'dark-mode',
          label: darkMode ? 'Dark Mode: Enabled' : 'Dark Mode: Disabled',
          icon: darkMode ? Moon : Sun,
          action: () => setDarkMode(!darkMode),
          type: 'toggle',
          value: darkMode
        }
      ]
    },
    {
      title: 'Notifications',
      items: [
        {
          id: 'push-notifications',
          label: 'Push Notifications',
          icon: Bell,
          action: () => {},
          type: 'toggle',
          value: true
        }
      ]
    },
    {
      title: 'Account & Privacy',
      items: [
        {
          id: 'profile-settings',
          label: 'Profile Settings',
          icon: User,
          action: () => {},
          type: 'link'
        },
        {
          id: 'privacy',
          label: 'Privacy Policy',
          icon: Shield,
          action: () => {},
          type: 'link'
        }
      ]
    },
    {
      title: 'App Info',
      items: [
        {
          id: 'language',
          label: 'Language',
          icon: Globe,
          action: () => {},
          type: 'link',
          detail: 'English'
        },
        {
          id: 'about',
          label: 'About Puzzle Share',
          icon: Info,
          action: () => {},
          type: 'link'
        }
      ]
    }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6 pb-12"
    >
      <div className="px-1">
        <h2 className="text-2xl font-black tracking-tight dark:text-white">Settings</h2>
        <p className="text-xs text-black/40 dark:text-white/40 font-bold uppercase tracking-widest mt-1">Customize your experience</p>
      </div>

      <div className="space-y-6">
        {sections.map((section, idx) => (
          <div key={idx} className="space-y-2">
            <h3 className="text-[10px] font-black uppercase tracking-widest text-black/40 dark:text-white/40 px-4">{section.title}</h3>
            <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-black/5 dark:border-white/5 overflow-hidden shadow-sm divide-y divide-black/5 dark:divide-white/5">
              {section.items.map((item) => (
                <div 
                  key={item.id}
                  className="flex items-center justify-between p-4 hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl flex items-center justify-center">
                      <item.icon className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <span className="font-bold text-sm dark:text-white">{item.label}</span>
                  </div>

                  {item.type === 'toggle' ? (
                    <button 
                      onClick={item.action}
                      className={`w-10 h-6 rounded-full transition-colors relative ${item.value ? 'bg-emerald-600' : 'bg-black/10 dark:bg-white/10'}`}
                    >
                      <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${item.value ? 'left-5' : 'left-1'}`} />
                    </button>
                  ) : (
                    <button onClick={item.action} className="flex items-center gap-2">
                      {item.detail && <span className="text-xs text-black/40 dark:text-white/40 font-bold">{item.detail}</span>}
                      <ChevronRight className="w-4 h-4 text-black/20 dark:text-white/20" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}

        {user && (
          <button 
            onClick={() => {
              logout();
              onBack();
            }}
            className="w-full bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 font-bold py-4 rounded-3xl flex items-center justify-center gap-2 hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            LOG OUT
          </button>
        )}
      </div>
    </motion.div>
  );
}
