'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, X, Check, Brain, ShieldAlert, Heart } from 'lucide-react';
import { springTransitions, fadeInUpVariants } from './dashboard-animation-utils';

interface NotificationsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NotificationsPanel({ isOpen, onClose }: NotificationsPanelProps) {
  const [alerts, setAlerts] = React.useState([
    {
      id: 1,
      title: 'Skill Gap Warning',
      desc: 'ATS parsing scans report missing TypeScript variables in Developer Grid projects profile.',
      time: '1 hour ago',
      icon: <Brain className="w-4 h-4 text-cyan-400" />,
      unread: true,
    },
    {
      id: 2,
      title: 'Interview scheduled',
      desc: 'Airbnb interview set for June 20, 2026. Review matched questions list.',
      time: '1 day ago',
      icon: <ShieldAlert className="w-4 h-4 text-amber-400" />,
      unread: true,
    },
    {
      id: 3,
      title: 'New template version active',
      desc: 'Holographic Vision Light split design templates updated. Select standard layouts.',
      time: '3 days ago',
      icon: <Heart className="w-4 h-4 text-pink-400" />,
      unread: false,
    },
  ]);

  const markAllRead = () => {
    setAlerts(prev => prev.map(a => ({ ...a, unread: false })));
  };

  return (
    <div className="relative">
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[1000] flex justify-end font-mono select-none">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-[#020308]/65 backdrop-blur-sm"
            />

            {/* Panel drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={springTransitions.smooth}
              className="w-full max-w-sm h-full bg-[#020308]/95 border-l border-slate-900 shadow-2xl relative z-10 flex flex-col justify-between p-6"
            >
              <div className="space-y-6 flex-grow overflow-y-auto custom-scrollbar">
                
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-900">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4.5 h-4.5 text-indigo-400 animate-pulse" />
                    <span className="text-xs font-bold text-slate-100 uppercase tracking-widest">Alarms Panel</span>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="p-1 rounded-lg border border-slate-900 text-slate-500 hover:text-slate-100"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Mark read button */}
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-slate-500 font-bold uppercase tracking-wider">Telemetry notifications</span>
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer font-bold"
                  >
                    <Check className="w-3.5 h-3.5" /> Mark read
                  </button>
                </div>

                {/* Alerts List */}
                <div className="space-y-3.5">
                  {alerts.map((item, i) => (
                    <motion.div
                      key={item.id}
                      variants={fadeInUpVariants(i * 0.05)}
                      initial="hidden"
                      animate="visible"
                      className={`p-4 rounded-xl border flex gap-3 relative transition-all duration-300 ${
                        item.unread 
                          ? 'bg-slate-950 border-indigo-500/20 shadow-md shadow-indigo-500/5' 
                          : 'bg-slate-950/40 border-slate-900 opacity-60'
                      }`}
                    >
                      {item.unread && (
                        <span className="absolute top-3.5 right-3.5 w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                      )}
                      
                      <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-850 flex items-center justify-center shrink-0">
                        {item.icon}
                      </div>

                      <div className="space-y-1">
                        <h4 className="text-[10px] font-bold text-slate-200">{item.title}</h4>
                        <p className="text-[9.5px] text-slate-450 leading-relaxed font-light">{item.desc}</p>
                        <span className="text-[8px] text-slate-500 font-light block pt-1">{item.time}</span>
                      </div>
                    </motion.div>
                  ))}
                </div>

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
