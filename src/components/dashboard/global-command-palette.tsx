'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Sparkles,
  Clock,
  ArrowRight,
  Keyboard,
  FileText,
  LayoutGrid,
  FolderOpen,
  Trophy,
  Activity,
  Award,
  Settings,
  CreditCard,
  Moon,
  Sun,
  LogOut,
  Plus,
  Briefcase,
  Brain,
  Target
} from 'lucide-react';

interface GlobalCommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  resumes: any[];
  onSwitchTab: (tabId: any) => void;
  onSwitchTheme: () => void;
  onCreateResume: (templateId: string, title: string) => void;
  onLogout: () => void;
  currentTheme: 'dark' | 'light';
}

interface CommandItem {
  id: string;
  category: 'Recently Opened' | 'Navigation' | 'Templates' | 'Utilities' | 'Resumes';
  label: string;
  sublabel?: string;
  icon: React.ReactNode;
  action: () => void;
}

const saveToRecent = (id: string, title: string) => {
  try {
    const stored = localStorage.getItem('recent-resumes');
    let list = stored ? JSON.parse(stored) : [];
    list = list.filter((x: any) => x.id !== id);
    list.unshift({ id, title, timestamp: Date.now() });
    localStorage.setItem('recent-resumes', JSON.stringify(list));
  } catch (e) {
    console.error(e);
  }
};

export function GlobalCommandPalette({
  isOpen,
  onClose,
  resumes,
  onSwitchTab,
  onSwitchTheme,
  onCreateResume,
  onLogout,
  currentTheme
}: GlobalCommandPaletteProps) {
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const recentItems = useMemo(() => {
    if (typeof window === 'undefined') return [];
    try {
      const stored = localStorage.getItem('recent-resumes');
      if (stored) {
        const parsed = JSON.parse(stored);
        return parsed.slice(0, 3).map((item: any) => ({
          id: `recent-${item.id}`,
          category: 'Recently Opened' as const,
          label: item.title,
          sublabel: 'Resume Workspace Draft',
          icon: <Clock className="w-4 h-4 text-slate-500" />,
          action: () => {
            saveToRecent(item.id, item.title);
            window.location.href = `/builder/${item.id}`;
          }
        }));
      }
    } catch (e) {
      console.error(e);
    }
    return [];
  }, [isOpen]);

  // Static commands lists
  const staticCommands = useMemo<CommandItem[]>(() => [
    // Navigation
    {
      id: 'nav-dashboard',
      category: 'Navigation',
      label: 'Go to Overview Dashboard',
      sublabel: 'Global analytics & template selection',
      icon: <LayoutGrid className="w-4 h-4 text-indigo-400" />,
      action: () => onSwitchTab('dashboard')
    },
    {
      id: 'nav-resumes',
      category: 'Navigation',
      label: 'Go to All Resumes',
      sublabel: 'Directory of your created drafts',
      icon: <FolderOpen className="w-4 h-4 text-blue-400" />,
      action: () => onSwitchTab('resumes')
    },
    {
      id: 'nav-ai-workspace',
      category: 'Navigation',
      label: 'Go to AI Workspace Hub',
      sublabel: 'Intelligent AI Coach, Skill Analyzer & Cover Letters',
      icon: <Brain className="w-4 h-4 text-teal-400" />,
      action: () => onSwitchTab('ai-workspace')
    },
    {
      id: 'nav-job-tracker',
      category: 'Navigation',
      label: 'Go to Job Application Tracker',
      sublabel: 'Monitor interviewing, offers and status',
      icon: <Trophy className="w-4 h-4 text-purple-400" />,
      action: () => onSwitchTab('job-tracker')
    },
    {
      id: 'nav-templates',
      category: 'Navigation',
      label: 'Go to Templates Gallery',
      sublabel: 'Browse Canva-style resume layouts',
      icon: <LayoutGrid className="w-4 h-4 text-orange-400" />,
      action: () => onSwitchTab('templates')
    },
    {
      id: 'nav-analytics',
      category: 'Navigation',
      label: 'Go to Resume Analytics Suite',
      sublabel: 'Check access metrics, views and downloads',
      icon: <Activity className="w-4 h-4 text-rose-400" />,
      action: () => onSwitchTab('analytics')
    },
    {
      id: 'nav-settings',
      category: 'Navigation',
      label: 'Open Account & Profile Settings',
      sublabel: 'Modify display name, notifications and billing plans',
      icon: <Settings className="w-4 h-4 text-slate-400" />,
      action: () => onSwitchTab('settings')
    },

    // Templates
    {
      id: 'tmpl-ats',
      category: 'Templates',
      label: 'Use ATS Friendly Template',
      sublabel: 'Create new standard single-column text layout',
      icon: <Plus className="w-4 h-4 text-blue-400" />,
      action: () => onCreateResume('ats', 'My ATS Resume')
    },
    {
      id: 'tmpl-tech',
      category: 'Templates',
      label: 'Use Developer & Tech Template',
      sublabel: 'Create new grid layout with project highlights',
      icon: <Plus className="w-4 h-4 text-teal-400" />,
      action: () => onCreateResume('tech', 'My Technical Resume')
    },
    {
      id: 'tmpl-executive',
      category: 'Templates',
      label: 'Use Executive Split Template',
      sublabel: 'Create new corporate dark-sidebar split design',
      icon: <Plus className="w-4 h-4 text-indigo-400" />,
      action: () => onCreateResume('executive', 'My Executive Resume')
    },
    {
      id: 'tmpl-creative',
      category: 'Templates',
      label: 'Use Creative Accent Template',
      sublabel: 'Create new modern styled color layout',
      icon: <Plus className="w-4 h-4 text-rose-400" />,
      action: () => onCreateResume('creative', 'My Creative Resume')
    },

    // Utilities
    {
      id: 'util-theme',
      category: 'Utilities',
      label: `Switch Workspace to ${currentTheme === 'dark' ? 'Light' : 'Dark'} Mode`,
      sublabel: 'Toggle application theme variables',
      icon: currentTheme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-500" />,
      action: () => onSwitchTheme()
    },
    {
      id: 'util-logout',
      category: 'Utilities',
      label: 'Sign Out of AI Resume Builder',
      sublabel: 'Clear active session credentials',
      icon: <LogOut className="w-4 h-4 text-rose-450" />,
      action: () => onLogout()
    }
  ], [currentTheme, onSwitchTab, onSwitchTheme, onCreateResume, onLogout]);

  // Combine dynamic resumes with static commands
  const allCommands = useMemo<CommandItem[]>(() => {
    const resumeCommands: CommandItem[] = resumes.map(r => ({
      id: `resume-${r.id}`,
      category: 'Resumes',
      label: r.title,
      sublabel: `ATS Match rating. Updated on ${new Date(r.updated_at).toLocaleDateString()}`,
      icon: <FileText className="w-4 h-4 text-indigo-400/80" />,
      action: () => {
        saveToRecent(r.id, r.title);
        window.location.href = `/builder/${r.id}`;
      }
    }));
    return [...staticCommands, ...resumeCommands];
  }, [resumes, staticCommands]);

  // Filters commands based on search. Show recents + popular when empty
  const activeCommandsList = useMemo(() => {
    if (!search.trim()) {
      const defaultCommands = staticCommands.filter(c => 
        ['nav-dashboard', 'nav-resumes', 'nav-ai-workspace', 'tmpl-ats', 'util-theme'].includes(c.id)
      );
      return [...recentItems, ...defaultCommands];
    }
    return allCommands.filter(cmd =>
      cmd.label.toLowerCase().includes(search.toLowerCase()) ||
      cmd.category.toLowerCase().includes(search.toLowerCase()) ||
      (cmd.sublabel && cmd.sublabel.toLowerCase().includes(search.toLowerCase()))
    );
  }, [search, allCommands, staticCommands, recentItems]);

  // Loop indexes on arrow navigate

  // Keyboard navigation logic
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % activeCommandsList.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + activeCommandsList.length) % activeCommandsList.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const selected = activeCommandsList[selectedIndex];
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
  }, [isOpen, activeCommandsList, selectedIndex, onClose]);

  // Keep selected item in view viewport scroll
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
      setTimeout(() => {
        setSearch('');
        setSelectedIndex(0);
      }, 0);
    }
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[12vh] px-4">
          
          {/* Backdrop Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-md"
          />

          {/* Dialog Container Panel */}
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.97 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="w-full max-w-lg rounded-2xl bg-slate-900/40 backdrop-blur-2xl border border-slate-800/80 overflow-hidden flex flex-col max-h-[440px] shadow-2xl z-10"
          >
            {/* Input Header Area */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-800/60 bg-slate-950/20">
              <Search className="w-4 h-4 text-slate-500 shrink-0" />
              <input
                type="text"
                autoFocus
                placeholder="Search resumes, templates, utilities or navigation..."
                value={search}
                onChange={e => {
                  setSearch(e.target.value);
                  setSelectedIndex(0);
                }}
                className="w-full bg-transparent text-xs focus:outline-none text-white placeholder:text-slate-550 border-0"
              />
              <span className="flex items-center gap-0.5 px-2 py-0.5 rounded border border-slate-800 bg-slate-950 text-[9px] text-slate-500 font-mono font-bold shrink-0 shadow-sm">
                ESC
              </span>
            </div>

            {/* List scroll elements */}
            <div ref={listRef} className="flex-grow overflow-y-auto p-2 space-y-3">
              {activeCommandsList.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-xs font-light">
                  No matching workspace actions found.
                </div>
              ) : (
                // Group items by category block
                (Object.entries(
                  activeCommandsList.reduce((acc, cmd) => {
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
                      {items.map(cmd => {
                        const globalIdx = activeCommandsList.findIndex(c => c.id === cmd.id);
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
                                isActive ? 'bg-indigo-500/10 border-indigo-500/20' : 'bg-slate-950 border-slate-850'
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

            {/* Keyboard tips Footer */}
            <div className="px-4 py-2 border-t border-slate-800/60 bg-slate-950/20 flex items-center justify-between text-[9px] text-slate-500 font-medium">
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
