'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Sparkles, Terminal, Keyboard, Sun, Moon, ArrowRight, Layout, Circle, Zap, Clock, LogOut } from 'lucide-react';
import { springTransitions } from './dashboard-animation-utils';

interface DashboardCommandCenterProps {
  isOpen: boolean;
  onClose: () => void;
  resumes: any[];
  onSwitchTab: (tabId: any) => void;
  onSwitchTheme: () => void;
  onCreateResume: (templateId: string, title: string) => void;
  onLogout: () => void;
  currentTheme: 'dark' | 'light' | 'neon-cyber' | 'midnight-purple';
}

interface CommandItem {
  id: string;
  category: 'Navigation' | 'Templates' | 'Utilities' | 'Resumes';
  label: string;
  sublabel?: string;
  icon: React.ReactNode;
  action: () => void;
}

export function DashboardCommandCenter({
  isOpen,
  onClose,
  resumes,
  onSwitchTab,
  onSwitchTheme,
  onCreateResume,
  onLogout,
  currentTheme,
}: DashboardCommandCenterProps) {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  // Recent resumes local storage query
  const recentItems = useMemo(() => {
    if (typeof window === 'undefined') return [];
    try {
      const stored = localStorage.getItem('recent-resumes');
      if (stored) {
        const parsed = JSON.parse(stored);
        return parsed.slice(0, 2).map((item: any) => ({
          id: `recent-${item.id}`,
          category: 'Resumes' as const,
          label: item.title,
          sublabel: 'Resume Workspace Draft',
          icon: <Clock className="w-4 h-4 text-slate-500" />,
          action: () => {
            window.location.href = `/builder/${item.id}`;
          }
        }));
      }
    } catch (e) {
      console.error(e);
    }
    return [];
  }, [isOpen]);

  const staticCommands = useMemo<CommandItem[]>(() => [
    // Navigation
    {
      id: 'nav-dashboard',
      category: 'Navigation',
      label: 'Go to Overview Dashboard',
      sublabel: 'General analytics & stats overview',
      icon: <Layout className="w-4 h-4 text-indigo-400" />,
      action: () => onSwitchTab('dashboard')
    },
    {
      id: 'nav-resumes',
      category: 'Navigation',
      label: 'Go to Resume Workspace',
      sublabel: 'Directory of your created drafts',
      icon: <Circle className="w-4 h-4 text-blue-400" />,
      action: () => onSwitchTab('resumes')
    },
    {
      id: 'nav-ai-workspace',
      category: 'Navigation',
      label: 'Go to AI Workspace Hub',
      sublabel: 'Intelligent AI Coach, Skill Analyzer & Cover Letters',
      icon: <Circle className="w-4 h-4 text-teal-400" />,
      action: () => onSwitchTab('ai-workspace')
    },
    {
      id: 'nav-job-tracker',
      category: 'Navigation',
      label: 'Go to Job Tracker',
      sublabel: 'Track interviewing status',
      icon: <Circle className="w-4 h-4 text-purple-400" />,
      action: () => onSwitchTab('job-tracker')
    },
    {
      id: 'nav-templates',
      category: 'Navigation',
      label: 'Go to Templates Gallery',
      sublabel: 'Browse Canva-style resume layouts',
      icon: <Circle className="w-4 h-4 text-orange-400" />,
      action: () => onSwitchTab('templates')
    },
    {
      id: 'nav-analytics',
      category: 'Navigation',
      label: 'Go to Resume Analytics',
      sublabel: 'View ATS performance and growth charts',
      icon: <Circle className="w-4 h-4 text-pink-400" />,
      action: () => onSwitchTab('analytics')
    },
    {
      id: 'nav-settings',
      category: 'Navigation',
      label: 'Go to Account Settings',
      sublabel: 'Manage profile details and subscriptions',
      icon: <Circle className="w-4 h-4 text-slate-400" />,
      action: () => onSwitchTab('settings')
    },

    // Templates
    {
      id: 'tmpl-ats',
      category: 'Templates',
      label: 'Use ATS Friendly Template',
      sublabel: 'Create new standard single-column text layout',
      icon: <Circle className="w-4 h-4 text-blue-400" />,
      action: () => onCreateResume('ats', 'My ATS Resume')
    },
    {
      id: 'tmpl-tech',
      category: 'Templates',
      label: 'Use Developer & Tech Template',
      sublabel: 'Create new grid layout with project highlights',
      icon: <Circle className="w-4 h-4 text-teal-400" />,
      action: () => onCreateResume('tech', 'My Technical Resume')
    },

    // Utilities
    {
      id: 'util-theme',
      category: 'Utilities',
      label: `Toggle Workspace Theme`,
      sublabel: 'Toggle application theme parameters',
      icon: currentTheme === 'light' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-400" />,
      action: () => onSwitchTheme()
    },
    {
      id: 'util-logout',
      category: 'Utilities',
      label: 'Sign Out of AI Resume Builder',
      sublabel: 'Clear active session credentials',
      icon: <LogOut className="w-4 h-4 text-rose-500" />,
      action: () => onLogout()
    }
  ], [currentTheme, onSwitchTab, onSwitchTheme, onCreateResume, onLogout]);

  // Combine dynamic resumes with static commands
  const allCommands = useMemo<CommandItem[]>(() => {
    const resumeCommands: CommandItem[] = resumes.map(r => ({
      id: `resume-${r.id}`,
      category: 'Resumes',
      label: r.title,
      sublabel: `Last updated: ${new Date(r.updated_at).toLocaleDateString()}`,
      icon: <Circle className="w-4 h-4 text-indigo-400/80" />,
      action: () => {
        window.location.href = `/builder/${r.id}`;
      }
    }));
    return [...staticCommands, ...recentItems, ...resumeCommands];
  }, [resumes, staticCommands, recentItems]);

  const filteredCommands = useMemo(() => {
    if (!search.trim()) {
      return staticCommands.filter(c => 
        ['nav-dashboard', 'nav-resumes', 'nav-ai-workspace', 'tmpl-ats', 'util-theme'].includes(c.id)
      );
    }
    return allCommands.filter(cmd =>
      cmd.label.toLowerCase().includes(search.toLowerCase()) ||
      cmd.category.toLowerCase().includes(search.toLowerCase()) ||
      (cmd.sublabel && cmd.sublabel.toLowerCase().includes(search.toLowerCase()))
    );
  }, [search, allCommands, staticCommands]);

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
        setSelectedIndex(prev => (prev + 1) % filteredCommands.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + filteredCommands.length) % filteredCommands.length);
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

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[999] flex items-start justify-center pt-[15vh] px-4 font-mono select-none"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard Command Center"
        >
          {/* Backdrop blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#020308]/75 backdrop-blur-md"
          />

          {/* Dialog Container */}
          <motion.div
            initial={{ opacity: 0, y: -15, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -15, scale: 0.98 }}
            transition={springTransitions.smooth}
            className="w-full max-w-lg rounded-2xl bg-slate-950/80 border border-slate-800/80 overflow-hidden flex flex-col max-h-[420px] shadow-2xl relative z-10"
          >
            {/* Input Header */}
            <div className="flex items-center gap-3.5 px-4.5 py-4 border-b border-slate-900 bg-slate-950/30">
              <Search className="w-4.5 h-4.5 text-slate-500 shrink-0" />
              <input
                type="text"
                autoFocus
                placeholder="Search resumes, switch dashboard tabs or logout..."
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

            {/* List results */}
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
                ) as [string, CommandItem[]][]).map(([category, items]) => (
                  <div key={category} className="space-y-1">
                    <h5 className="text-[9px] font-black uppercase tracking-widest text-slate-500 px-2.5 py-1">
                      {category}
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
                                {cmd.sublabel && (
                                  <div className="text-[9px] text-slate-500 truncate mt-0.5 font-light">
                                    {cmd.sublabel}
                                  </div>
                                )}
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

            {/* Short keys */}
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
