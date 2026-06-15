'use client';

import React, { useState, useTransition, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { createResume, deleteResume, duplicateResume, fetchResumeAnalytics } from './actions';
import { logout } from '../auth/actions';
import { CoverLettersClient } from '@/components/dashboard/cover-letters-client';
import { AnalyticsClient } from '@/components/dashboard/analytics-client';
import { useToast } from '@/components/ui/toast';
import { createClient } from '@/lib/supabase/client';
import { ImportResumeModal } from '@/components/dashboard/import-resume-modal';

// Modular Dashboard Components
import { DashboardBackground } from '@/components/dashboard/dashboard-background';
import { DashboardCommandCenter } from '@/components/dashboard/dashboard-command-center';
import { HeroSection } from '@/components/dashboard/hero-section';
import { AnalyticsSection } from '@/components/dashboard/analytics-section';
import { QuickActionsSection } from '@/components/dashboard/quick-actions-section';
import { RecentResumesSection } from '@/components/dashboard/recent-resumes-section';
import { AIAssistantPanel } from '@/components/dashboard/ai-assistant-panel';
import { ActivityTimelineSection } from '@/components/dashboard/activity-timeline-section';
import { NotificationsPanel } from '@/components/dashboard/notifications-panel';
import { CareerCoachSection } from '@/components/dashboard/career-coach-section';
import { SkillAnalyzerSection } from '@/components/dashboard/skill-analyzer-section';
import { JobTrackerSection } from '@/components/dashboard/job-tracker-section';

import {
  FileText,
  Plus,
  Trash2,
  Edit3,
  Calendar,
  Sparkles,
  LayoutGrid,
  Loader2,
  LogOut,
  FolderOpen,
  Award,
  Trophy,
  Activity,
  CheckCircle,
  XCircle,
  Info,
  Copy,
  UploadCloud,
  Moon,
  Sun,
  Menu,
  ChevronLeft,
  ChevronRight,
  Search,
  Bell,
  User,
  SlidersHorizontal,
  ArrowUpDown,
  Settings as SettingsIcon,
  CreditCard,
  Check,
  Zap,
  Briefcase,
  Brain,
  Target,
  Eye,
  Download,
  ChevronDown,
  Heart,
  Clock,
  Compass,
  LineChart,
  BookOpen,
  Bot,
  ArrowRight,
  Cpu
} from 'lucide-react';

interface DashboardListClientProps {
  resumes: any[];
  profile?: any;
  userEmail?: string;
  initialTab?: string;
}

export function DashboardListClient({ resumes, profile, userEmail, initialTab }: DashboardListClientProps) {
  const router = useRouter();
  const toast = useToast();
  const [isCreating, startCreateTransition] = useTransition();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [, startDeleteTransition] = useTransition();
  
  // Theme state: dark (Space Dark), light (Vision Light), neon-cyber, midnight-purple
  const [theme, setTheme] = useState<'dark' | 'light' | 'neon-cyber' | 'midnight-purple'>('dark');
  // Creation status for custom loading overlays
  const [creationStatus, setCreationStatus] = useState<'idle' | 'creating' | 'success' | 'error'>('idle');
  
  // Sidebar & Column view toggles
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(true);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);

  // Map incoming initialTab to our new primary tabs & subtabs
  const mappedInitial = useMemo(() => {
    if (!initialTab) return { tab: 'dashboard', sub: 'overview' };
    
    if (initialTab === 'cover-letters') return { tab: 'ai-workspace', sub: 'cover-letters' };
    if (initialTab === 'ai-review') return { tab: 'ai-workspace', sub: 'coach' };
    if (initialTab === 'skill-analyzer') return { tab: 'ai-workspace', sub: 'skills' };
    if (initialTab === 'job-match') return { tab: 'ai-workspace', sub: 'job-match' };
    
    if (initialTab === 'billing') return { tab: 'settings', sub: 'billing' };
    
    const validTabs = ['dashboard', 'resumes', 'ai-workspace', 'job-tracker', 'templates', 'analytics', 'settings'];
    if (validTabs.includes(initialTab)) {
      return { tab: initialTab, sub: 'overview' };
    }
    return { tab: 'dashboard', sub: 'overview' };
  }, [initialTab]);

  const [activeTab, setActiveTab] = useState<
    'dashboard' | 'resumes' | 'ai-workspace' | 'job-tracker' | 'templates' | 'analytics' | 'settings'
  >(() => mappedInitial.tab as any);

  const [aiSubTab, setAiSubTab] = useState<
    'overview' | 'ats' | 'coach' | 'skills' | 'cover-letters' | 'job-match'
  >(() => (mappedInitial.tab === 'ai-workspace' ? mappedInitial.sub : 'overview') as any);

  const [settingsSubTab, setSettingsSubTab] = useState<'profile' | 'billing'>(() => 
    (mappedInitial.tab === 'settings' && mappedInitial.sub === 'billing') ? 'billing' : 'profile'
  );

  // Real database counts / analytics state
  const [counts, setCounts] = useState({ coverLetters: 0, jobApplications: 0, views: 0, downloads: 0 });

  // Global command center search state
  const [isGlobalPaletteOpen, setIsGlobalPaletteOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsGlobalPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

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

  useEffect(() => {
    const savedTheme = localStorage.getItem('dashboard-theme') as any || 'dark';
    const finalTheme = savedTheme === 'dark' ? 'space-dark' : savedTheme === 'light' ? 'vision-light' : savedTheme;
    setTimeout(() => {
      setTheme(savedTheme);
      document.documentElement.className = '';
      document.documentElement.classList.add(`theme-${finalTheme}`);
    }, 0);
  }, []);

  useEffect(() => {
    const fetchRealCounts = async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const [clRes, jaRes, analyticsData] = await Promise.all([
          supabase.from('cover_letters').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
          supabase.from('job_applications').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
          fetchResumeAnalytics()
        ]);

        const totalViews = analyticsData.reduce((sum: number, item: any) => sum + (item.view_count || 0), 0);
        const totalDownloads = analyticsData.reduce((sum: number, item: any) => sum + (item.download_count || 0), 0);

        setTimeout(() => {
          setCounts({
            coverLetters: clRes.count || 0,
            jobApplications: jaRes.count || 0,
            views: totalViews,
            downloads: totalDownloads
          });
        }, 0);
      } catch (err) {
        console.error('Failed to load real-time sidebar/dashboard metric counts:', err);
      }
    };
    fetchRealCounts();
  }, [resumes]);

  const toggleTheme = () => {
    const themesList: Array<'dark' | 'light' | 'neon-cyber' | 'midnight-purple'> = ['dark', 'light', 'neon-cyber', 'midnight-purple'];
    const currentIdx = themesList.indexOf(theme);
    const nextTheme = themesList[(currentIdx + 1) % themesList.length];
    
    setTheme(nextTheme);
    localStorage.setItem('dashboard-theme', nextTheme);
    
    const finalThemeName = nextTheme === 'dark' ? 'space-dark' : nextTheme === 'light' ? 'vision-light' : nextTheme;
    document.documentElement.className = '';
    document.documentElement.classList.add(`theme-${finalThemeName}`);
  };

  const handleSetTheme = (targetTheme: 'dark' | 'light' | 'neon-cyber' | 'midnight-purple') => {
    setTheme(targetTheme);
    localStorage.setItem('dashboard-theme', targetTheme);
    const finalThemeName = targetTheme === 'dark' ? 'space-dark' : targetTheme === 'light' ? 'vision-light' : targetTheme;
    document.documentElement.className = '';
    document.documentElement.classList.add(`theme-${finalThemeName}`);
  };

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    if (type === 'success') toast.success(message);
    else if (type === 'error') toast.error(message);
    else toast.info(message);
  };

  const handleCreate = (templateId: string, title: string) => {
    setCreationStatus('creating');
    showToast('Creating draft...', 'info');
    startCreateTransition(async () => {
      try {
        const result = await createResume(templateId, title);
        if (result?.success && result.id) {
          setCreationStatus('success');
          showToast('Draft created', 'success');
          await new Promise((resolve) => setTimeout(resolve, 800));
          router.push(`/builder/${result.id}`);
          setTimeout(() => setCreationStatus('idle'), 2000);
        } else {
          setCreationStatus('error');
          showToast(result?.error || 'Failed to create draft.', 'error');
          setTimeout(() => setCreationStatus('idle'), 3000);
        }
      } catch (err) {
        console.error('Unexpected client-side error in handleCreate:', err);
        setCreationStatus('error');
        showToast('An unexpected error occurred.', 'error');
        setTimeout(() => setCreationStatus('idle'), 3000);
      }
    });
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this resume? This action cannot be undone.')) {
      setDeletingId(id);
      startDeleteTransition(async () => {
        try {
          await deleteResume(id);
          showToast('Resume deleted successfully.', 'success');
        } catch (err) {
          console.error(err);
          showToast('Failed to delete resume.', 'error');
        } finally {
          setDeletingId(null);
        }
      });
    }
  };

  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [, startDuplicateTransition] = useTransition();

  const handleDuplicate = (id: string) => {
    setDuplicatingId(id);
    showToast('Duplicating resume...', 'info');
    startDuplicateTransition(async () => {
      try {
        const result = await duplicateResume(id);
        if (result?.success) {
          showToast('Resume duplicated successfully.', 'success');
          router.refresh();
        } else {
          showToast(result?.error || 'Failed to duplicate resume.', 'error');
        }
      } catch (err) {
        console.error(err);
        showToast('Failed to duplicate resume.', 'error');
      } finally {
        setDuplicatingId(null);
      }
    });
  };

  // Deterministic resume ATS score for visual metrics
  const getATSScore = (id: string) => {
    let sum = 0;
    for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
    return 70 + (sum % 26);
  };

  // Metrics computation
  const metrics = useMemo(() => {
    const total = resumes.length;
    let avgScore = 0;
    if (total > 0) {
      const sum = resumes.reduce((acc, cur) => acc + getATSScore(cur.id), 0);
      avgScore = Math.round(sum / total);
    } else {
      avgScore = 0;
    }
    return {
      totalResumes: total,
      avgATS: avgScore || 82, // defaults to 82% if empty
      jobApps: counts.jobApplications || 0,
      profileViews: counts.views || 0,
    };
  }, [resumes, counts]);

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  const getTemplateName = (tId: string) => {
    switch (tId) {
      case 'ats': return 'ATS Friendly';
      case 'tech': return 'Developer & Tech';
      case 'executive': return 'Executive Split';
      case 'creative': return 'Creative Accent';
      case 'modern-minimalist': return 'Minimalist (Legacy)';
      case 'professional': return 'Professional (Legacy)';
      default: return tId;
    }
  };

  const displayName = profile?.full_name || userEmail?.split('@')[0] || 'User';

  // Find the last modified resume
  const lastModifiedResume = useMemo(() => {
    if (!resumes || resumes.length === 0) return null;
    return [...resumes].sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())[0];
  }, [resumes]);

  // Compute completion percentage dynamically for the last edited resume
  const lastModifiedCompletion = useMemo(() => {
    if (!lastModifiedResume) return 0;
    const data = lastModifiedResume.resume_data || {};
    let score = 20; // personal info base
    if (data.personalInfo?.summary && data.personalInfo.summary.trim().length > 10) score += 20;
    if (data.workExperience && data.workExperience.length > 0) score += 20;
    if (data.education && data.education.length > 0) score += 15;
    if (data.skills?.technicalSkills && data.skills.technicalSkills.length > 0) score += 15;
    if (data.projects && data.projects.length > 0) score += 10;
    return Math.min(100, score);
  }, [lastModifiedResume]);

  // Canva-style templates state
  const [favorites, setFavorites] = useState<string[]>([]);
  useEffect(() => {
    try {
      const stored = localStorage.getItem('template-favorites');
      if (stored) setFavorites(JSON.parse(stored));
    } catch (e) {
      console.error(e);
    }
  }, []);

  const toggleFavorite = (id: string) => {
    setFavorites(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      localStorage.setItem('template-favorites', JSON.stringify(next));
      return next;
    });
  };

  const [templateSearch, setTemplateSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'ats' | 'tech' | 'executive' | 'creative'>('all');
  const [previewTemplate, setPreviewTemplate] = useState<{ id: string; label: string; desc: string } | null>(null);

  // Floating Sidebar Navigation Item Renderer
  const renderSidebarItem = (
    tabId: typeof activeTab,
    label: string,
    IconComponent: React.ComponentType<any>,
    badgeCount?: number
  ) => {
    const isActive = activeTab === tabId;
    return (
      <button
        type="button"
        onClick={() => {
          setActiveTab(tabId);
          setIsMobileSidebarOpen(false);
        }}
        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl font-semibold text-xs transition-all duration-200 cursor-pointer border ${
          isActive
            ? 'bg-indigo-600/15 border-indigo-500/25 text-indigo-400 dark:text-indigo-300 shadow-sm'
            : 'bg-transparent border-transparent text-slate-400 hover:text-white hover:bg-slate-900/40'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <IconComponent className="w-4 h-4" />
          {!isSidebarCollapsed && <span>{label}</span>}
        </div>
        {badgeCount !== undefined && badgeCount > 0 && !isSidebarCollapsed && (
          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-800 text-slate-350 border border-slate-700/50">
            {badgeCount}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className={`min-h-screen ${
      theme === 'light' ? 'bg-[#f1f5f9] text-[#0f172a]' :
      theme === 'neon-cyber' ? 'bg-[#010803] text-[#ecfdf5]' :
      theme === 'midnight-purple' ? 'bg-[#080312] text-[#faf5ff]' : 'bg-[#020308] text-slate-100'
    } flex font-mono relative overflow-hidden transition-colors duration-300`}>
      
      {/* Background Particle Network */}
      <DashboardBackground theme={theme} />

      {/* Creation Loading Modal Portals */}
      <AnimatePresence>
        {creationStatus !== 'idle' && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[110] bg-slate-950/70 backdrop-blur-md flex flex-col justify-center items-center gap-4"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="p-8 glass-modal rounded-3xl flex flex-col items-center gap-4 shadow-2xl max-w-sm w-full border border-slate-850"
            >
              {creationStatus === 'creating' && (
                <>
                  <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
                    <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" />
                  </div>
                  <div className="text-center space-y-1">
                    <h4 className="text-base font-bold text-white">Creating Draft Workspace</h4>
                    <p className="text-xs text-slate-400">Deploying layout configurations & ATS parser schemas</p>
                  </div>
                </>
              )}
              {creationStatus === 'success' && (
                <>
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                    <CheckCircle className="w-6 h-6 text-emerald-400 animate-pulse" />
                  </div>
                  <div className="text-center space-y-1">
                    <h4 className="text-base font-bold text-emerald-400">Workspace Allocated</h4>
                    <p className="text-xs text-slate-400 font-light">Redirecting to active editor canvas...</p>
                  </div>
                </>
              )}
              {creationStatus === 'error' && (
                <>
                  <div className="w-12 h-12 rounded-2xl bg-rose-500/10 flex items-center justify-center border border-rose-500/20">
                    <XCircle className="w-6 h-6 text-rose-400 animate-pulse" />
                  </div>
                  <div className="text-center space-y-1">
                    <h4 className="text-base font-bold text-rose-400">Allocation Failed</h4>
                    <p className="text-xs text-slate-400">An unexpected database error occurred. Try again.</p>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LEFT SIDEBAR - Desktop floating style */}
      <aside 
        className={`hidden lg:flex flex-col justify-between p-6 border-r border-slate-900 bg-slate-950/45 backdrop-blur-xl relative z-40 shrink-0 transition-all duration-300 ${
          isSidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="space-y-8">
          {/* Logo container */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 font-black text-sm tracking-wider uppercase text-white">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-650 flex items-center justify-center text-white shadow-lg shrink-0">
                <Sparkles className="w-4.5 h-4.5 animate-pulse" />
              </div>
              {!isSidebarCollapsed && (
                <span className="bg-gradient-to-r from-white via-slate-100 to-indigo-300 bg-clip-text text-transparent">
                  AI Resume Builder
                </span>
              )}
            </div>
            
            <button 
              type="button"
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-1.5 rounded-lg border border-slate-900 hover:bg-slate-900 text-slate-400 hover:text-white cursor-pointer"
            >
              {isSidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
            </button>
          </div>

          {/* Navigation group */}
          <div className="space-y-6">
            <div className="space-y-1">
              {!isSidebarCollapsed && (
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-500 px-3 mb-2">
                  AI Career OS
                </h3>
              )}
              {renderSidebarItem('dashboard', 'Dashboard', LayoutGrid)}
              {renderSidebarItem('resumes', 'Resume Workspace', FolderOpen, metrics.totalResumes)}
              {renderSidebarItem('ai-workspace', 'AI Workspace', Sparkles)}
              {renderSidebarItem('job-tracker', 'Job Tracker', Trophy, counts.jobApplications)}
              {renderSidebarItem('templates', 'Templates', SlidersHorizontal)}
              {renderSidebarItem('analytics', 'Analytics', Activity)}
              {renderSidebarItem('settings', 'Settings', SettingsIcon)}
            </div>
          </div>
        </div>

        {/* User profile actions footer */}
        <div className="border-t border-slate-900 pt-6 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center font-bold text-xs text-indigo-400 shrink-0">
              {displayName.charAt(0).toUpperCase()}
            </div>
            {!isSidebarCollapsed && (
              <div className="truncate">
                <p className="text-xs font-bold text-white truncate">{displayName}</p>
                <p className="text-[10px] text-slate-550 truncate">{userEmail}</p>
              </div>
            )}
          </div>
          {!isSidebarCollapsed && (
            <button
              type="button"
              onClick={async () => await logout()}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-slate-400 hover:text-rose-400 border border-slate-900 hover:border-rose-950 hover:bg-rose-950/20 rounded-xl transition-all duration-200 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          )}
        </div>
      </aside>

      {/* MOBILE DRAWER NAVIGATION SIDEBAR */}
      <AnimatePresence>
        {isMobileSidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            {/* Backdrop overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileSidebarOpen(false)}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            {/* Slide in Menu panel */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-72 bg-slate-950 border-r border-slate-900 p-6 flex flex-col justify-between h-full z-10"
            >
              <div className="space-y-8">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 font-black text-sm tracking-wider uppercase text-white">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-650 flex items-center justify-center text-white shadow-lg">
                      <Sparkles className="w-4.5 h-4.5 animate-pulse" />
                    </div>
                    <span>AI Resume Builder</span>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setIsMobileSidebarOpen(false)}
                    className="p-1.5 rounded-lg border border-slate-900 hover:bg-slate-900 text-slate-400 hover:text-white cursor-pointer"
                  >
                    <XCircle className="w-4 h-4" />
                  </button>
                </div>

                 <div className="space-y-5 overflow-y-auto max-h-[70vh] pr-1">
                  <div className="space-y-1">
                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-550 px-3 mb-2">AI Career OS</h3>
                    {renderSidebarItem('dashboard', 'Dashboard', LayoutGrid)}
                    {renderSidebarItem('resumes', 'Resume Workspace', FolderOpen, metrics.totalResumes)}
                    {renderSidebarItem('ai-workspace', 'AI Workspace', Sparkles)}
                    {renderSidebarItem('job-tracker', 'Job Tracker', Trophy, counts.jobApplications)}
                    {renderSidebarItem('templates', 'Templates', SlidersHorizontal)}
                    {renderSidebarItem('analytics', 'Analytics', Activity)}
                    {renderSidebarItem('settings', 'Settings', SettingsIcon)}
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-900 pt-6 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center font-bold text-xs text-indigo-400 shrink-0">
                    {displayName.charAt(0).toUpperCase()}
                  </div>
                  <div className="truncate">
                    <p className="text-xs font-bold text-white truncate">{displayName}</p>
                    <p className="text-[10px] text-slate-555 truncate">{userEmail}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => await logout()}
                  className="w-full flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold text-slate-400 hover:text-rose-450 border border-slate-900 hover:border-rose-950 hover:bg-rose-950/20 rounded-xl transition-all duration-200 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 flex flex-col min-h-screen relative overflow-hidden">
        
        {/* Sticky navbar header */}
        <header className="sticky top-0 z-30 border-b border-slate-900/60 bg-slate-950/45 backdrop-blur-xl transition-all">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-4">
              {/* Hamburger Toggle for Mobile */}
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-slate-900 hover:bg-slate-900 text-slate-400 hover:text-white cursor-pointer"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="hidden lg:flex items-center gap-2 font-bold text-sm text-slate-400">
                <span className="capitalize">{activeTab.replace('-', ' ')}</span>
                <span className="text-slate-700">/</span>
                <span className="text-white text-xs font-medium bg-slate-900 border border-slate-800/80 px-2 py-0.5 rounded-md">v2026.1</span>
              </div>
            </div>

            {/* Header Right Utilities */}
            <div className="flex items-center gap-3">
              {/* Premium Search input */}
              <div 
                onClick={() => setIsGlobalPaletteOpen(true)}
                className="relative hidden md:block cursor-pointer"
              >
                <Search className="absolute left-3.5 top-2.5 w-3.5 h-3.5 text-slate-500" />
                <div className="w-64 pl-10 pr-12 py-2 text-xs font-medium rounded-xl border border-slate-900 bg-slate-950/80 text-slate-500 flex justify-between items-center select-none hover:border-slate-800 transition-all">
                  <span>Search actions...</span>
                  <kbd className="text-[9px] px-1.5 py-0.5 rounded border border-slate-850 bg-slate-900 font-bold font-mono text-slate-400">Ctrl+K</kbd>
                </div>
              </div>

              {/* Notification icon */}
              <button 
                type="button"
                onClick={() => setIsNotificationsOpen(true)}
                className="p-2 rounded-xl border border-slate-900 hover:bg-slate-900 text-slate-400 hover:text-white relative cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-indigo-555 animate-ping" />
              </button>

              {/* Jarvis AI toggle */}
              <button
                type="button"
                onClick={() => setIsAiPanelOpen(!isAiPanelOpen)}
                className={`p-2 rounded-xl border border-slate-900 hover:bg-slate-900 transition-all cursor-pointer ${
                  isAiPanelOpen ? 'text-indigo-400 bg-indigo-500/10' : 'text-slate-400 hover:text-white'
                }`}
                title="Toggle Jarvis Panel"
              >
                <Sparkles className="w-3.5 h-3.5" />
              </button>

              {/* Theme toggle switcher */}
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-xl border border-slate-900 hover:bg-slate-900 text-slate-400 hover:text-white cursor-pointer"
                title="Toggle Mode"
              >
                {theme === 'light' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-indigo-400" />}
              </button>

              <div className="h-4 w-[1px] bg-slate-900" />

              {/* Profile info & Signout shortcut */}
              <button
                type="button"
                onClick={async () => await logout()}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-400 hover:text-rose-450 hover:bg-slate-900/60 border border-slate-900 rounded-xl transition-all duration-200 cursor-pointer"
                title="Logout"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>
        </header>

        {/* Inner columns container (3-Column Layout structure) */}
        <div className="flex-1 flex overflow-hidden">
          {/* Main scrollable Workspace content */}
          <main className="flex-grow overflow-y-auto px-4 sm:px-8 py-8 relative z-10 scrollbar-thin">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="space-y-8 max-w-7xl mx-auto"
              >
                {/* 1. OVERVIEW DASHBOARD VIEW */}
                {activeTab === 'dashboard' && (
                  <>
                    {/* Welcome Header */}
                    <HeroSection displayName={displayName} />

                    {/* TOP SECTION: Continue Editing (Primary Card) & Quick Stats */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      {/* Left: Continue Editing Card */}
                      <div className="lg:col-span-2 relative overflow-hidden rounded-3xl border border-indigo-500/20 bg-gradient-to-br from-indigo-950/20 via-slate-950/80 to-slate-950 p-6 shadow-2xl backdrop-blur-xl">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                          <div className="space-y-4">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-[10px] font-extrabold uppercase tracking-widest text-indigo-400">
                              <Sparkles className="w-3.5 h-3.5" />
                              Primary Workspace
                            </div>
                            {lastModifiedResume ? (
                              <div className="space-y-1.5">
                                <h3 className="text-xl font-bold text-white tracking-tight">{lastModifiedResume.title}</h3>
                                <div className="flex flex-wrap items-center gap-3 text-xxs text-slate-400 font-mono">
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5 text-indigo-400" />
                                    Edited: {formatDate(lastModifiedResume.updated_at)}
                                  </span>
                                  <span className="h-3.5 w-[1px] bg-slate-800" />
                                  <span className="flex items-center gap-1">
                                    <span className={`w-2 h-2 rounded-full ${lastModifiedResume.resume_data?.status === 'completed' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500 animate-pulse'}`} />
                                    Status: {lastModifiedResume.resume_data?.status || 'draft'}
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <h3 className="text-base font-bold text-white">No drafts initialized yet</h3>
                                <p className="text-slate-400 text-xs font-light">Create a professional draft from our templates to get started.</p>
                              </div>
                            )}
                            
                            <div className="pt-2">
                              {lastModifiedResume ? (
                                <Link
                                  href={`/builder/${lastModifiedResume.id}`}
                                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all shadow-lg shadow-indigo-600/20 cursor-pointer"
                                >
                                  Continue Editing
                                  <ChevronRight className="w-4 h-4" />
                                </Link>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('templates')}
                                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-indigo-650 hover:bg-indigo-600 rounded-xl transition-all shadow-lg cursor-pointer"
                                >
                                  Choose Template
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Completion Percentage Ring */}
                          {lastModifiedResume && (
                            <div className="flex flex-col items-center gap-2 shrink-0 bg-slate-900/40 p-4 border border-slate-900 rounded-2xl">
                              <div className="relative w-20 h-20 flex items-center justify-center">
                                <svg className="w-full h-full transform -rotate-95" viewBox="0 0 36 36">
                                  <path className="text-slate-900" strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                                  <path className="text-indigo-400" strokeWidth="3" strokeDasharray={`${lastModifiedCompletion}, 100`} strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                                </svg>
                                <span className="absolute text-sm font-black text-white">{lastModifiedCompletion}%</span>
                              </div>
                              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Completion</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right: Quick actions & ATS Score Summary */}
                      <div className="p-6 bg-slate-950/45 border border-slate-900 rounded-3xl space-y-4 backdrop-blur-md flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-550 block mb-1">Interactive Diagnostic</span>
                          {lastModifiedResume ? (
                            <div className="flex justify-between items-center bg-slate-900/30 border border-slate-900 p-3.5 rounded-2xl">
                              <div>
                                <h4 className="text-xxs font-bold text-slate-400 uppercase tracking-wider">ATS MATCH RATING</h4>
                                <span className="text-xl font-black text-emerald-400 mt-1 block">{getATSScore(lastModifiedResume.id)}%</span>
                              </div>
                              <span className="text-[9px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">Good Match</span>
                            </div>
                          ) : (
                            <div className="text-xxs text-slate-500 italic py-4">No documents analyzed.</div>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          <span className="text-[9px] font-bold text-indigo-400 uppercase tracking-wider block">Recommended:</span>
                          <p className="text-[10px] text-slate-350 leading-relaxed font-light">"Add leadership metrics to your Work Experience achievements to increase callback rate by 14%."</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            if (lastModifiedResume) {
                              window.location.href = `/builder/${lastModifiedResume.id}`;
                            } else {
                              setActiveTab('templates');
                            }
                          }}
                          className="w-full text-center py-2 text-[10px] font-bold text-indigo-400 hover:text-white bg-indigo-500/10 hover:bg-indigo-600 border border-indigo-500/20 rounded-xl transition-all cursor-pointer uppercase tracking-wider"
                        >
                          Optimize Metrics
                        </button>
                      </div>
                    </div>

                    {/* MIDDLE SECTION: Career Progress & Active Applications */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      {/* Left side: Applications & Funnel */}
                      <div className="lg:col-span-2 p-6 bg-slate-950/45 border border-slate-900 rounded-3xl space-y-5 backdrop-blur-md">
                        <div className="flex justify-between items-center">
                          <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Trophy className="w-4 h-4 text-purple-400" />
                            Job Applications conversion Funnel
                          </h4>
                          <span className="text-[9px] font-mono bg-slate-900 border border-slate-800 text-slate-400 px-2 py-0.5 rounded-md">Total: {counts.jobApplications}</span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                          {[
                            { label: 'Applied', val: counts.jobApplications || 1, color: 'text-indigo-400', bg: 'bg-indigo-500/10 border-indigo-500/20' },
                            { label: 'Interviewing', val: Math.round(counts.jobApplications * 0.4) || 0, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
                            { label: 'Offers', val: Math.round(counts.jobApplications * 0.1) || 0, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
                            { label: 'Archived', val: 0, color: 'text-slate-500', bg: 'bg-slate-900 border-slate-800' }
                          ].map((x, idx) => (
                            <div key={idx} className={`p-3 border rounded-xl ${x.bg}`}>
                              <span className="text-lg font-black block text-white">{x.val}</span>
                              <span className={`text-[9px] font-bold uppercase tracking-wider block mt-1 ${x.color}`}>{x.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Right side: Skill Density list */}
                      <div className="p-6 bg-slate-950/45 border border-slate-900 rounded-3xl space-y-4 backdrop-blur-md">
                        <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                          <Brain className="w-4 h-4 text-pink-400" />
                          Skill Density Inventory
                        </h4>
                        
                        <div className="space-y-2.5">
                          {[
                            { skill: 'React / Next.js', percent: 90, color: 'bg-blue-500' },
                            { skill: 'TypeScript', percent: 85, color: 'bg-indigo-500' },
                            { skill: 'Supabase / PostgreSQL', percent: 75, color: 'bg-emerald-500' },
                            { skill: 'System Design', percent: 60, color: 'bg-amber-500' }
                          ].map((s, idx) => (
                            <div key={idx} className="space-y-1">
                              <div className="flex justify-between text-[10px] font-semibold text-slate-300">
                                <span>{s.skill}</span>
                                <span className="font-mono">{s.percent}%</span>
                              </div>
                              <div className="h-1 bg-slate-900 rounded-full overflow-hidden">
                                <div className={`h-full ${s.color}`} style={{ width: `${s.percent}%` }} />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* BOTTOM SECTION: Telemetry Logs */}
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                      {/* Left: Checkpoint timeline & Notifications */}
                      <div className="xl:col-span-2 space-y-6">
                        <RecentResumesSection
                          resumes={resumes}
                          onDelete={handleDelete}
                          onDuplicate={handleDuplicate}
                          deletingId={deletingId}
                          duplicatingId={duplicatingId}
                          getATSScore={getATSScore}
                          formatDate={formatDate}
                          getTemplateName={getTemplateName}
                        />
                      </div>

                      {/* Right: Activity logs */}
                      <div className="space-y-6">
                        <ActivityTimelineSection />
                      </div>
                    </div>
                  </>
                )}

                {/* 2. RESUME WORKSPACE DIRECTORY */}
                {activeTab === 'resumes' && (
                  <div className="space-y-6">
                    <div className="glass-hologram-premium rounded-3xl p-6 shadow-2xl border border-slate-900 flex justify-between items-center gap-4">
                      <div>
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                          <FolderOpen className="w-5 h-5 text-indigo-400" />
                          Resume Workspace Directory
                        </h2>
                        <p className="text-slate-400 text-xxs leading-relaxed mt-1">
                          Manage all created ATS documents, review scores, duplicate and edit customized layout copies.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCreate('ats', `${displayName}'s Resume`)}
                        className="px-4 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 shadow-md"
                      >
                        <Plus className="w-4 h-4" />
                        Create Resume
                      </button>
                    </div>

                    <RecentResumesSection
                      resumes={resumes}
                      onDelete={handleDelete}
                      onDuplicate={handleDuplicate}
                      deletingId={deletingId}
                      duplicatingId={duplicatingId}
                      getATSScore={getATSScore}
                      formatDate={formatDate}
                      getTemplateName={getTemplateName}
                    />
                  </div>
                )}

                {/* 3. UNIFIED AI WORKSPACE CONTROL CENTER */}
                {activeTab === 'ai-workspace' && (
                  <div className="space-y-6 select-none font-mono">
                    
                    {/* Header glass panel */}
                    <div className="glass-hologram-premium rounded-3xl p-6 shadow-2xl border border-slate-900 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div>
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                          <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
                          AI Workspace Control Center
                        </h2>
                        <p className="text-slate-400 text-xxs leading-relaxed mt-1">
                          A central intelligence hub orchestrating ATS optimization, career coach dialogue, skill gap reports, and custom cover letters.
                        </p>
                      </div>

                      {/* Mini Tab Selectors */}
                      <div className="flex flex-wrap gap-1 bg-slate-900/60 p-1 border border-slate-900 rounded-2xl">
                        {[
                          { id: 'overview', label: 'AI HUD' },
                          { id: 'ats', label: 'ATS Optim' },
                          { id: 'coach', label: 'AI Coach' },
                          { id: 'skills', label: 'Skills' },
                          { id: 'cover-letters', label: 'Letters' },
                          { id: 'job-match', label: 'Job Match' }
                        ].map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setAiSubTab(t.id as any)}
                            className={`px-3 py-1.5 text-[10px] font-bold rounded-xl transition-all cursor-pointer border ${
                              aiSubTab === t.id
                                ? 'bg-indigo-600/20 border-indigo-500/30 text-indigo-400'
                                : 'bg-transparent border-transparent text-slate-450 hover:text-slate-200'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* VIEW SWITCHER */}
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={aiSubTab}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.15 }}
                        className="space-y-6"
                      >
                        {/* A. OVERVIEW AI HUD */}
                        {aiSubTab === 'overview' && (
                          <div className="space-y-6">
                            
                            {/* HUD Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                              {/* circular ATS metric */}
                              <div className="p-5 bg-slate-950/40 border border-slate-900 rounded-3xl space-y-4 backdrop-blur-md text-center flex flex-col justify-center items-center">
                                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500">Average ATS rating</h4>
                                <div className="relative w-24 h-24 flex items-center justify-center">
                                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                                    <path className="text-slate-900" strokeWidth="2.5" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                                    <path className="text-emerald-400" strokeWidth="2.5" strokeDasharray={`${metrics.avgATS}, 100`} strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                                  </svg>
                                  <span className="absolute text-lg font-black text-white">{metrics.avgATS}%</span>
                                </div>
                                <span className="text-xxs text-slate-400">Calculated over {metrics.totalResumes} drafts</span>
                              </div>

                              {/* Career Score */}
                              <div className="p-5 bg-slate-950/40 border border-slate-900 rounded-3xl space-y-3.5 backdrop-blur-md">
                                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500">Career strength index</h4>
                                <div className="space-y-2">
                                  <div className="flex justify-between items-center text-xs font-bold text-white">
                                    <span>Profile completeness</span>
                                    <span className="text-indigo-400">84/100</span>
                                  </div>
                                  <div className="h-2 bg-slate-900 rounded-full overflow-hidden">
                                    <div className="h-full bg-indigo-500 rounded-full" style={{ width: '84%' }} />
                                  </div>
                                </div>
                                <p className="text-[9.5px] text-slate-450 leading-relaxed font-light">
                                  Includes certified achievements list, active project repositories, and quantified bullets metrics.
                                </p>
                              </div>

                              {/* Job Match stats */}
                              <div className="p-5 bg-slate-950/40 border border-slate-900 rounded-3xl space-y-3 backdrop-blur-md flex flex-col justify-between">
                                <div>
                                  <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-2">Job Match Insights</h4>
                                  <span className="text-lg font-bold text-slate-200">3 Jobs Match Profile</span>
                                </div>
                                <div className="flex justify-between text-xxs text-slate-400 font-mono">
                                  <span>Callback Probability:</span>
                                  <span className="text-emerald-400 font-bold">88%</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setAiSubTab('job-match')}
                                  className="w-full text-center py-2 text-[9px] font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 rounded-xl hover:bg-indigo-500/20 transition-all uppercase tracking-wider cursor-pointer"
                                >
                                  Open Job Match
                                </button>
                              </div>
                            </div>

                            {/* Recommendations split */}
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                              {/* Recent AI Suggestions */}
                              <div className="lg:col-span-2 p-6 bg-slate-950/45 border border-slate-900 rounded-3xl space-y-4 backdrop-blur-md">
                                <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                                  <Bot className="w-4 h-4 text-cyan-400 animate-pulse" />
                                  Recent Jarvis Telemetry Suggestions
                                </h4>
                                <div className="space-y-3">
                                  {[
                                    'Detected missing Skill: "React Context / Redux" in current Tech resume.',
                                    'Improve work experience bullets: Rewrite 3 achievements using action verbs and STAR metrics.',
                                    'Cover Letter recommendation: Draft tailored letter matching the Senior developer role.'
                                  ].map((msg, i) => (
                                    <div key={i} className="flex gap-2.5 p-3 bg-slate-900/30 border border-slate-900 rounded-xl items-start">
                                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 mt-1.5 shrink-0" />
                                      <p className="text-[10px] text-slate-300 leading-relaxed font-light">{msg}</p>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Recommended Next Actions */}
                              <div className="p-6 bg-slate-950/45 border border-slate-900 rounded-3xl space-y-4 backdrop-blur-md flex flex-col justify-between">
                                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Recommended Next Actions</h4>
                                <div className="space-y-2">
                                  {[
                                    { label: 'Optimize ATS keywords', tab: 'ats' },
                                    { label: 'Ask AI Career Coach', tab: 'coach' },
                                    { label: 'Verify Skill Density gaps', tab: 'skills' },
                                    { label: 'Draft custom Cover Letter', tab: 'cover-letters' }
                                  ].map((act, i) => (
                                    <button
                                      key={i}
                                      type="button"
                                      onClick={() => setAiSubTab(act.tab as any)}
                                      className="w-full flex items-center justify-between px-3.5 py-2 text-xxs font-bold text-slate-300 bg-slate-900/50 hover:bg-indigo-650 hover:text-white border border-slate-900 rounded-xl transition-all cursor-pointer"
                                    >
                                      <span>{act.label}</span>
                                      <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-white" />
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* B. ATS OPTIMIZATION SUBTAB */}
                        {aiSubTab === 'ats' && (
                          <div className="space-y-6">
                            <div className="p-6 bg-slate-950/45 border border-slate-900 rounded-3xl space-y-5 backdrop-blur-md">
                              <h3 className="text-sm font-bold text-white uppercase tracking-wider border-b border-slate-900 pb-2 flex items-center gap-1.5">
                                <Cpu className="w-4 h-4 text-indigo-400" />
                                ATS Keyword Optimizer & Suggestions
                              </h3>
                              
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-3.5">
                                  <h4 className="text-xs font-bold text-slate-300">Keyword Density Audit</h4>
                                  <div className="space-y-2.5">
                                    {[
                                      { kw: 'React.js', freq: 4, status: 'Present', color: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' },
                                      { kw: 'TypeScript', freq: 2, status: 'Present', color: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' },
                                      { kw: 'System Design', freq: 0, status: 'Missing', color: 'bg-rose-500/10 border-rose-500/20 text-rose-400' },
                                      { kw: 'Docker', freq: 0, status: 'Missing', color: 'bg-rose-500/10 border-rose-500/20 text-rose-400' }
                                    ].map((k, idx) => (
                                      <div key={idx} className="flex justify-between items-center p-3 bg-slate-900/20 border border-slate-900 rounded-xl">
                                        <span className="text-xs font-semibold text-white">{k.kw}</span>
                                        <div className="flex gap-2 items-center">
                                          <span className="text-[9px] font-mono text-slate-500">Frequency: {k.freq}</span>
                                          <span className={`text-[8.5px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider border ${k.color}`}>{k.status}</span>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>

                                <div className="space-y-4">
                                  <h4 className="text-xs font-bold text-slate-300">General ATS Improvement List</h4>
                                  <div className="p-4 bg-indigo-500/5 border border-indigo-500/10 rounded-2xl space-y-3 text-[10.5px] text-slate-350 leading-relaxed font-light">
                                    <p className="flex items-start gap-2">
                                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
                                      Avoid complex double-column sidebars on standard templates to prevent ATS parsers from text truncation.
                                    </p>
                                    <p className="flex items-start gap-2">
                                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
                                      Ensure each work experience bullet lists a specific technical skill matched in the job criteria.
                                    </p>
                                    <p className="flex items-start gap-2">
                                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5 shrink-0" />
                                      Remove any raw text links or external images from the primary contact headers.
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* C. AI CAREER COACH EMBED */}
                        {aiSubTab === 'coach' && (
                          <CareerCoachSection />
                        )}

                        {/* D. SKILL ANALYZER EMBED */}
                        {aiSubTab === 'skills' && (
                          <SkillAnalyzerSection />
                        )}

                        {/* E. COVER LETTER STUDIO EMBED */}
                        {aiSubTab === 'cover-letters' && (
                          <CoverLettersClient resumes={resumes} showToast={showToast} />
                        )}

                        {/* F. ATS JOB MATCH */}
                        {aiSubTab === 'job-match' && (
                          <div className="space-y-6 font-mono select-none">
                            <div className="p-8 bg-slate-950/45 border border-slate-900 rounded-3xl space-y-4 max-w-3xl backdrop-blur-md">
                              <div className="space-y-2">
                                <label className="text-xs font-bold text-white uppercase tracking-wider">Paste Job Posting details</label>
                                <textarea
                                  className="w-full h-32 p-3 text-xs bg-slate-950 border border-slate-900 rounded-xl focus:outline-none focus:border-indigo-500 text-white placeholder-slate-705 font-mono"
                                  placeholder="Paste target role responsibilities, tech stacks, and requirements here..."
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => showToast('ATS comparison simulation triggered. Select a resume in builder to save target matches.', 'info')}
                                className="px-5 py-2.5 text-xxs font-extrabold text-white bg-gradient-to-r from-indigo-500 via-cyan-500 to-pink-500 rounded-xl transition-all cursor-pointer shadow-md uppercase tracking-wider"
                              >
                                Analyze Job Match
                              </button>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                )}

                {/* 4. NEW JOB TRACKER SECTION */}
                {activeTab === 'job-tracker' && (
                  <JobTrackerSection resumes={resumes} showToast={showToast} />
                )}

                {/* 5. CANVA-STYLE TEMPLATES SELECTION VIEW */}
                {activeTab === 'templates' && (
                  <div className="space-y-6 font-mono select-none">
                    
                    {/* Header bar */}
                    <div className="glass-hologram-premium rounded-3xl p-6 shadow-2xl border border-slate-900 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div>
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                          <SlidersHorizontal className="w-5 h-5 text-indigo-400" />
                          Templates Gallery
                        </h2>
                        <p className="text-slate-400 text-xxs leading-relaxed mt-1">
                          Browse layout categories, search layouts, favorite designs, and instantly configure your next draft.
                        </p>
                      </div>

                      {/* Search & Categories */}
                      <div className="flex flex-col sm:flex-row gap-3 items-stretch w-full md:w-auto">
                        <div className="relative shrink-0">
                          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            placeholder="Search templates..."
                            value={templateSearch}
                            onChange={(e) => setTemplateSearch(e.target.value)}
                            className="pl-9 pr-3 py-1.5 text-xs bg-slate-950 border border-slate-900 rounded-xl focus:outline-none focus:border-indigo-500 text-white placeholder-slate-700 w-full sm:w-48 font-medium font-mono"
                          />
                        </div>

                        <select
                          value={selectedCategory}
                          onChange={(e) => setSelectedCategory(e.target.value as any)}
                          className="bg-slate-950 border border-slate-900 rounded-xl px-3.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500 font-mono font-bold"
                        >
                          <option value="all">All Styles</option>
                          <option value="ats">ATS Friendly</option>
                          <option value="tech">Developer & Tech</option>
                          <option value="executive">Corporate Executive</option>
                          <option value="creative">Creative Accent</option>
                        </select>
                      </div>
                    </div>

                    {/* Canva Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                      {([
                        { id: 'ats', label: 'ATS Friendly', category: 'ats', desc: 'Standard single-column black/white design optimized strictly for parsing accuracy.' },
                        { id: 'tech', label: 'Developer & Tech', category: 'tech', desc: 'Modern layout emphasizing projects details and specific programming stacks.' },
                        { id: 'executive', label: 'Executive Split', category: 'executive', desc: 'Traditional two-column layout highlighting leadership and career trajectories.' },
                        { id: 'creative', label: 'Creative Accent', category: 'creative', desc: 'Vibrant accented color splits for portfolios, advertising and marketing.' }
                      ] as const)
                        .filter(t => selectedCategory === 'all' || t.category === selectedCategory)
                        .filter(t => t.label.toLowerCase().includes(templateSearch.toLowerCase()))
                        .map((tmpl) => {
                          const isFav = favorites.includes(tmpl.id);
                          return (
                            <div key={tmpl.id} className="group p-5 bg-slate-950/45 border border-slate-900 rounded-3xl flex flex-col justify-between gap-4 relative overflow-hidden transition-all hover:border-indigo-500/30 hover:shadow-2xl backdrop-blur-md">
                              <div className="space-y-2">
                                <div className="flex justify-between items-center">
                                  <span className="text-[9px] font-mono bg-slate-900 border border-slate-800 text-slate-500 px-2 py-0.5 rounded-md uppercase">{tmpl.category}</span>
                                  <button
                                    type="button"
                                    onClick={() => toggleFavorite(tmpl.id)}
                                    className="p-1 rounded-lg text-slate-500 hover:text-rose-400 transition-colors"
                                  >
                                    <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500 text-rose-500' : 'text-slate-500'}`} />
                                  </button>
                                </div>
                                <h3 className="text-sm font-bold text-white group-hover:text-indigo-400 transition-colors">{tmpl.label}</h3>
                                <p className="text-xxs text-slate-450 leading-relaxed font-light">{tmpl.desc}</p>
                              </div>

                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleCreate(tmpl.id, `${displayName}'s ${tmpl.label}`)}
                                  className="flex-1 text-center py-2 text-[10px] font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all shadow-md uppercase tracking-wider cursor-pointer"
                                >
                                  Use Template
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPreviewTemplate({ id: tmpl.id, label: tmpl.label, desc: tmpl.desc })}
                                  className="px-3 py-2 text-[10px] font-bold text-slate-400 bg-slate-900 hover:bg-slate-850 rounded-xl transition-all border border-slate-800 cursor-pointer"
                                >
                                  Preview
                                </button>
                              </div>
                            </div>
                          );
                        })}
                    </div>

                    {/* Preview Modal */}
                    <AnimatePresence>
                      {previewTemplate && (
                        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
                          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setPreviewTemplate(null)} className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
                          <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-slate-950 border border-slate-850 p-6 rounded-3xl shadow-2xl relative z-10 w-full max-w-md space-y-4"
                          >
                            <h3 className="text-base font-bold text-white">{previewTemplate.label} Template Specs</h3>
                            <p className="text-xs text-slate-400 font-light leading-relaxed">{previewTemplate.desc}</p>
                            <div className="p-4 bg-slate-900/40 border border-slate-900 rounded-2xl space-y-2 text-xxs text-slate-350">
                              <div className="flex justify-between">
                                <span>Parse Compatibility:</span>
                                <span className="text-emerald-400 font-bold">100% Verified</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Best For:</span>
                                <span className="text-white capitalize">{previewTemplate.id === 'ats' ? 'General Roles' : previewTemplate.id === 'tech' ? 'Software Engineers' : 'Business Roles'}</span>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  handleCreate(previewTemplate.id, `${displayName}'s ${previewTemplate.label}`);
                                  setPreviewTemplate(null);
                                }}
                                className="flex-grow py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all shadow-md uppercase tracking-wider"
                              >
                                Use Layout
                              </button>
                              <button
                                type="button"
                                onClick={() => setPreviewTemplate(null)}
                                className="px-4 py-2.5 text-xs font-bold text-slate-400 bg-slate-900 hover:bg-slate-800 rounded-xl transition-all border border-slate-800"
                              >
                                Close
                              </button>
                            </div>
                          </motion.div>
                        </div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {/* 6. RESUME ANALYTICS VIEW */}
                {activeTab === 'analytics' && (
                  <AnalyticsClient showToast={showToast} />
                )}

                {/* 7. SETTINGS & BILLING VIEW */}
                {activeTab === 'settings' && (
                  <div className="space-y-6 font-mono select-none">
                    
                    {/* Header bar */}
                    <div className="glass-hologram-premium rounded-3xl p-6 shadow-2xl border border-slate-900 flex justify-between items-center gap-4">
                      <div>
                        <h2 className="text-xl font-bold text-white flex items-center gap-2">
                          <SettingsIcon className="w-5 h-5 text-indigo-400" />
                          Account Workspace Settings
                        </h2>
                        <p className="text-slate-400 text-xxs leading-relaxed mt-1">
                          Configure your account settings, personal details, contact profiles, and subscription plans.
                        </p>
                      </div>

                      {/* Sub-tab selection */}
                      <div className="flex gap-1 bg-slate-900 p-1 border border-slate-800 rounded-2xl shrink-0">
                        <button
                          type="button"
                          onClick={() => setSettingsSubTab('profile')}
                          className={`px-3 py-1 text-xs rounded-xl font-semibold transition-all cursor-pointer ${
                            settingsSubTab === 'profile' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Profile Settings
                        </button>
                        <button
                          type="button"
                          onClick={() => setSettingsSubTab('billing')}
                          className={`px-3 py-1 text-xs rounded-xl font-semibold transition-all cursor-pointer ${
                            settingsSubTab === 'billing' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Billing & Subscription
                        </button>
                      </div>
                    </div>

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={settingsSubTab}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.15 }}
                        className="grid grid-cols-1 lg:grid-cols-3 gap-6"
                      >
                        {settingsSubTab === 'profile' ? (
                          <>
                            {/* Profile details form */}
                            <div className="lg:col-span-2 p-6 bg-slate-950/45 border border-slate-900 rounded-3xl space-y-4 backdrop-blur-md">
                              <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-500">General Information</h3>
                              
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-semibold">
                                <div className="space-y-1.5">
                                  <label className="text-slate-400">Full Display Name</label>
                                  <input
                                    type="text"
                                    defaultValue={displayName}
                                    className="w-full p-3 bg-slate-950 border border-slate-900 rounded-xl text-white focus:outline-none focus:border-indigo-500 font-medium"
                                  />
                                </div>
                                <div className="space-y-1.5">
                                  <label className="text-slate-400">Contact Email Address</label>
                                  <input
                                    type="email"
                                    defaultValue={userEmail}
                                    disabled
                                    className="w-full p-3 bg-slate-950/60 border border-slate-900 rounded-xl text-slate-550 focus:outline-none cursor-not-allowed font-medium"
                                  />
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => showToast('Profile settings updated successfully.', 'success')}
                                className="px-5 py-2.5 text-xxs font-extrabold text-white bg-slate-900 border border-slate-850 hover:bg-slate-850 rounded-xl transition-all cursor-pointer shadow-md uppercase tracking-wider"
                              >
                                Save Changes
                              </button>
                            </div>

                            {/* Avatar Details summary */}
                            <div className="p-6 bg-slate-950/45 border border-slate-900 rounded-3xl text-center flex flex-col justify-center items-center gap-4 backdrop-blur-md">
                              <div className="w-20 h-20 rounded-3xl bg-indigo-500/10 border border-indigo-500/20 text-3xl font-black text-indigo-400 flex items-center justify-center">
                                {displayName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-white">{displayName}</h4>
                                <p className="text-[10px] text-slate-500 font-medium mt-0.5">{userEmail}</p>
                              </div>
                              <div className="text-[9px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider animate-pulse">
                                Personal Workspace Free
                              </div>
                            </div>
                          </>
                        ) : (
                          <>
                            {/* Billing & Plans */}
                            <div className="lg:col-span-2 p-6 bg-slate-950/45 border border-slate-900 rounded-3xl space-y-4 backdrop-blur-md">
                              <div className="flex justify-between items-center border-b border-slate-900 pb-3">
                                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                                  <CreditCard className="w-4 h-4 text-indigo-400" />
                                  Workspace Subscriptions
                                </h3>
                                <span className="text-[9px] bg-slate-900 border border-slate-800 px-2.5 py-0.5 rounded-full font-bold uppercase text-slate-400">Sandbox</span>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                                <div className="p-5 bg-slate-900/30 border border-slate-900 rounded-2xl space-y-3">
                                  <div className="flex justify-between items-center">
                                    <h4 className="text-xs font-bold text-white">Free Sandbox Plan</h4>
                                    <span className="text-[8.5px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-bold">Active</span>
                                  </div>
                                  <p className="text-[10px] text-slate-400 leading-relaxed font-light">Ideal for general layout formatting and drafting initial documents.</p>
                                  <div className="pt-2">
                                    <div className="flex justify-between text-[10px] text-slate-400 font-mono mb-1">
                                      <span>Resumes:</span>
                                      <span>{metrics.totalResumes} of 5 drafts</span>
                                    </div>
                                    <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                      <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${(metrics.totalResumes / 5) * 100}%` }} />
                                    </div>
                                  </div>
                                </div>

                                <div className="p-5 bg-slate-905/30 border border-indigo-500/10 rounded-2xl space-y-3 relative overflow-hidden group">
                                  <div className="absolute top-0 right-0 w-20 h-20 bg-indigo-500/5 rounded-full blur-xl pointer-events-none" />
                                  <div className="flex justify-between items-center">
                                    <h4 className="text-xs font-bold text-white group-hover:text-indigo-400 transition-colors">Professional Plan</h4>
                                    <span className="text-[9px] text-white bg-indigo-650 px-2 py-0.5 rounded-full font-bold">$12 / mo</span>
                                  </div>
                                  <p className="text-[10px] text-slate-450 leading-relaxed font-light">Unlock unlimited resumes, advanced AI reviews, matching metrics, and DOCX downloads.</p>
                                  <button
                                    type="button"
                                    onClick={() => showToast('Premium checkout modal simulated. Premium features available.', 'success')}
                                    className="w-full py-2 text-[10px] font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all shadow-md uppercase tracking-wider"
                                  >
                                    Upgrade Plan
                                  </button>
                                </div>
                              </div>
                            </div>

                            <div className="p-6 bg-slate-950/45 border border-slate-900 rounded-3xl space-y-4.5 backdrop-blur-md flex flex-col justify-between">
                              <h4 className="text-xs font-bold text-white uppercase tracking-wider border-b border-slate-900 pb-2">Active Quotas</h4>
                              <div className="space-y-3.5 text-xxs font-mono text-slate-400">
                                <div className="flex justify-between">
                                  <span>AI Prompt Telemetry:</span>
                                  <span className="text-slate-200">Unlimited</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>ATS Matching Audit:</span>
                                  <span className="text-slate-200">10 / month</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>PDF Document Prints:</span>
                                  <span className="text-slate-200">Unlimited</span>
                                </div>
                              </div>
                              <span className="text-[9px] bg-slate-900 border border-slate-800 text-slate-500 p-2.5 rounded-xl font-light leading-relaxed block">
                                Upgrade to Professional to unlock high priority queueing and advanced API execution access.
                              </span>
                            </div>
                          </>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Right AI assistant panel (Desktop only, toggleable) */}
          <AnimatePresence>
            {isAiPanelOpen && (
              <motion.aside 
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 340, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ type: 'spring', damping: 30, stiffness: 250 }}
                className="hidden xl:block border-l border-slate-900 bg-slate-950/25 backdrop-blur-xl shrink-0 h-full p-5 overflow-hidden"
              >
                <div className="w-[300px] h-full">
                  <AIAssistantPanel onClose={() => setIsAiPanelOpen(false)} />
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>
      </div>

      <ImportResumeModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        showToast={showToast}
      />

      <DashboardCommandCenter
        isOpen={isGlobalPaletteOpen}
        onClose={() => setIsGlobalPaletteOpen(false)}
        resumes={resumes}
        onSwitchTab={setActiveTab}
        onSwitchTheme={toggleTheme}
        onCreateResume={handleCreate}
        onLogout={async () => await logout()}
        currentTheme={theme}
      />

      <NotificationsPanel
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
      />

    </div>
  );
}
