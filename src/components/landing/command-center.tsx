'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Sparkles, Terminal, Keyboard, Sun, Moon, ArrowRight, Layout, Circle, Zap } from 'lucide-react';
import { springTransitions } from './animation-utils';

interface CommandCenterProps {
  isOpen: boolean;
  onClose: () => void;
  theme: 'space-dark' | 'vision-light' | 'neon-cyber' | 'midnight-purple';
  onThemeChange: (themeId: 'space-dark' | 'vision-light' | 'neon-cyber' | 'midnight-purple') => void;
  user: any;
  onStartTour: () => void;
}

interface CommandItem {
  id: string;
  category: 'Actions' | 'Themes' | 'Navigation' | 'Templates';
  label: string;
  sublabel: string;
  icon: React.ReactNode;
  action: () => void;
}

export function CommandCenter({
  isOpen,
  onClose,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  theme: _theme,
  onThemeChange,
  user,
  onStartTour,
}: CommandCenterProps) {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  // Define commands matching active scope
  const commands = useMemo<CommandItem[]>(() => {
    const list: CommandItem[] = [
      // Navigation
      {
        id: 'nav-dashboard',
        category: 'Navigation',
        label: user ? 'Go to Dashboard' : 'Create Free Account',
        sublabel: user ? 'Open user overview panel' : 'Get started to save your resume',
        icon: <Layout className="w-4 h-4 text-indigo-400" />,
        action: () => {
          window.location.href = user ? '/dashboard' : '/signup';
        },
      },
      {
        id: 'nav-login',
        category: 'Navigation',
        label: user ? 'Go to Dashboard' : 'Sign In',
        sublabel: user ? 'Open user overview panel' : 'Access existing resume files',
        icon: <ArrowRight className="w-4 h-4 text-blue-400" />,
        action: () => {
          window.location.href = user ? '/dashboard' : '/login';
        },
      },

      // Actions
      {
        id: 'action-tour',
        category: 'Actions',
        label: 'Launch Interactive Tour Guide',
        sublabel: 'Interactive layout highlights guide',
        icon: <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />,
        action: () => {
          onStartTour();
        },
      },

      // Themes
      {
        id: 'theme-space-dark',
        category: 'Themes',
        label: 'Switch to Space Dark theme',
        sublabel: 'Deep navy/blue futuristic environment',
        icon: <Moon className="w-4 h-4 text-indigo-400" />,
        action: () => onThemeChange('space-dark'),
      },
      {
        id: 'theme-vision-light',
        category: 'Themes',
        label: 'Switch to Vision Light theme',
        sublabel: 'Clean glass frosted workspace theme',
        icon: <Sun className="w-4 h-4 text-amber-400" />,
        action: () => onThemeChange('vision-light'),
      },
      {
        id: 'theme-neon-cyber',
        category: 'Themes',
        label: 'Switch to Neon Cyber theme',
        sublabel: 'High-intensity green cyberpunk style',
        icon: <Terminal className="w-4 h-4 text-emerald-400" />,
        action: () => onThemeChange('neon-cyber'),
      },
      {
        id: 'theme-midnight-purple',
        category: 'Themes',
        label: 'Switch to Midnight Purple theme',
        sublabel: 'Deep space plum and violet notes',
        icon: <Zap className="w-4 h-4 text-purple-400" />,
        action: () => onThemeChange('midnight-purple'),
      },

      // Templates
      {
        id: 'tmpl-ats',
        category: 'Templates',
        label: 'ATS Friendly Template',
        sublabel: 'Standard readable single-column framework',
        icon: <Circle className="w-4 h-4 text-cyan-400" />,
        action: () => {
          window.location.href = user ? '/dashboard' : '/signup';
        },
      },
      {
        id: 'tmpl-dev',
        category: 'Templates',
        label: 'Developer & Tech Template',
        sublabel: 'Double split design highlighting projects',
        icon: <Circle className="w-4 h-4 text-emerald-400" />,
        action: () => {
          window.location.href = user ? '/dashboard' : '/signup';
        },
      },
    ];
    return list;
  }, [user, onThemeChange, onStartTour]);

  // Filters based on query
  const filteredCommands = useMemo(() => {
    if (!search.trim()) return commands;
    return commands.filter(
      (cmd) =>
        cmd.label.toLowerCase().includes(search.toLowerCase()) ||
        cmd.sublabel.toLowerCase().includes(search.toLowerCase()) ||
        cmd.category.toLowerCase().includes(search.toLowerCase())
    );
  }, [search, commands]);

  // Loop indexes on arrow navigate
  useEffect(() => {
    const timer = setTimeout(() => {
      setSelectedIndex(0);
    }, 0);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % filteredCommands.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % filteredCommands.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const selected = filteredCommands[selectedIndex];
        if (selected) {
          selected.action();
          onClose();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredCommands, selectedIndex, onClose]);

  // Sync scroll viewport position
  useEffect(() => {
    if (listRef.current) {
      const activeEl = listRef.current.querySelector('[data-active="true"]');
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [selectedIndex]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        setSearch('');
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const categoryHeaders = {
    Actions: 'System Actions',
    Themes: 'Holographic Themes',
    Navigation: 'Page Navigation',
    Templates: 'Resume Templates',
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[999] flex items-start justify-center pt-[15vh] px-4 font-mono select-none"
          role="dialog"
          aria-modal="true"
          aria-label="Command Center Dialog"
        >
          {/* Blur backdrop overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#020308]/70 backdrop-blur-md"
          />

          {/* Dialog Body Panel */}
          <motion.div
            initial={{ opacity: 0, y: -15, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -15, scale: 0.98 }}
            transition={springTransitions.smooth}
            className="w-full max-w-lg rounded-2xl bg-slate-950/70 border border-slate-800/80 overflow-hidden flex flex-col max-h-[420px] shadow-2xl relative z-10"
          >
            {/* Input Header Panel */}
            <div className="flex items-center gap-3.5 px-4.5 py-4 border-b border-slate-900 bg-slate-950/30">
              <Search className="w-4.5 h-4.5 text-slate-500 shrink-0" />
              <input
                type="text"
                autoFocus
                placeholder="Search operating parameters or redirect paths..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-transparent text-xs focus:outline-none text-slate-100 placeholder:text-slate-500 border-0"
              />
              <button
                type="button"
                onClick={onClose}
                className="px-2 py-0.5 rounded border border-slate-800 bg-slate-900 text-[9px] text-slate-500 font-bold shrink-0 hover:text-slate-100"
              >
                ESC
              </button>
            </div>

            {/* List scrolls content */}
            <div ref={listRef} className="flex-grow overflow-y-auto p-2.5 space-y-3.5 custom-scrollbar">
              {filteredCommands.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-xs font-light">
                  No matching workspace actions found.
                </div>
              ) : (
                (Object.entries(
                  filteredCommands.reduce((acc, cmd) => {
                    if (!acc[cmd.category]) acc[cmd.category] = [];
                    acc[cmd.category].push(cmd);
                    return acc;
                  }, {} as Record<string, CommandItem[]>)
                ) as [keyof typeof categoryHeaders, CommandItem[]][]).map(([category, items]) => (
                  <div key={category} className="space-y-1">
                    <h5 className="text-[9px] font-black uppercase tracking-widest text-slate-500 px-2.5 py-1">
                      {categoryHeaders[category]}
                    </h5>
                    <div className="space-y-0.5">
                      {items.map((cmd) => {
                        const globalIdx = filteredCommands.findIndex((c) => c.id === cmd.id);
                        const isActive = globalIdx === selectedIndex;

                        return (
                          <button
                            key={cmd.id}
                            type="button"
                            data-active={isActive}
                            onClick={() => {
                              cmd.action();
                              onClose();
                            }}
                            className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-left rounded-xl transition-all cursor-pointer border ${
                              isActive
                                ? 'bg-indigo-500/10 border-indigo-500/30 text-white'
                                : 'bg-transparent border-transparent text-slate-400 hover:bg-slate-900/30 hover:text-white'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className={`p-1.5 rounded-lg shrink-0 border ${
                                isActive ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-slate-950 border-slate-900'
                              }`}>
                                {cmd.icon}
                              </div>
                              <div className="truncate">
                                <div className="text-xs font-bold text-slate-100">
                                  {cmd.label}
                                </div>
                                <div className="text-[9px] text-slate-500 truncate mt-0.5 font-light">
                                  {cmd.sublabel}
                                </div>
                              </div>
                            </div>
                            
                            {isActive && (
                              <ArrowRight className="w-3.5 h-3.5 text-indigo-400 animate-pulse shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Keyboard shortcuts Footer */}
            <div className="px-4.5 py-2.5 border-t border-slate-900 bg-slate-950/40 flex items-center justify-between text-[9px] text-slate-500 font-medium">
              <span className="flex items-center gap-1.5">
                <Keyboard className="w-3.5 h-3.5 text-slate-500" />
                Use <span className="font-bold text-slate-400">↑↓</span> to navigate, <span className="font-bold text-slate-400">Enter</span> to execute
              </span>
              <span>
                Ctrl + K
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
