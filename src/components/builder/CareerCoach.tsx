'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useFormContext } from 'react-hook-form';
import { ResumeValues } from '@/types/resume-schema';
import { CareerRoadmap, SkillGap, LearningRecommendation, WeeklyGoal, WeeklyGoalItem, ActionPlan, ActionPlanPhase, ActionPlanTask, ActionPlanMilestone } from '@/types/aiCareerCoach';
import { useToast } from '@/components/ui/toast';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain,
  Compass,
  BookOpen,
  Award,
  TrendingUp,
  BarChart3,
  MessageSquare,
  Calendar,
  DollarSign,
  UserCheck,
  Briefcase,
  Lock,
  Plus,
  Check,
  Loader2,
  ChevronRight,
  ChevronLeft,
  X,
  Send,
  RefreshCw,
  AlertTriangle,
  Copy,
  Download,
  Sparkles,
  CheckCircle2,
  ListChecks,
  Target,
  ArrowUpRight,
  HelpCircle,
  Clock,
  ExternalLink,
  BookMarked,
  ShieldCheck
} from 'lucide-react';

// ─── TYPES & INTERFACES ───────────────────────────────────────────────────────

type ModuleId = 
  | 'chat' 
  | 'roadmap' 
  | 'skills' 
  | 'interview' 
  | 'salary' 
  | 'paths' 
  | 'trends' 
  | 'learning' 
  | 'goals' 
  | 'action'
  | 'analytics';

interface ModuleDef {
  id: string;
  label: string;
  icon: React.ReactNode;
  category: 'core' | 'planning' | 'insights' | 'future' | 'coaching';
  description: string;
  isFuture?: boolean;
}

interface Message {
  role: 'user' | 'model';
  parts: string;
}

// ─── SHARED DASHBOARD COMPONENTS ──────────────────────────────────────────────

const SectionHeader: React.FC<{
  title: string;
  description?: string;
  badge?: string;
  actions?: React.ReactNode;
}> = ({ title, description, badge, actions }) => (
  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-900 pb-4 mb-5 select-none">
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-bold text-white tracking-tight uppercase">{title}</h3>
        {badge && (
          <span className="text-[8px] font-black text-indigo-400 bg-indigo-500/10 border border-indigo-500/25 px-2 py-0.5 rounded-full">
            {badge}
          </span>
        )}
      </div>
      {description && <p className="text-[10px] text-slate-450 leading-relaxed font-light">{description}</p>}
    </div>
    {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
  </div>
);

const EmptyStateCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  actionText?: string;
  onAction?: () => void;
}> = ({ icon, title, description, actionText, onAction }) => (
  <div className="bg-slate-950/40 border border-dashed border-slate-900 rounded-2xl p-8 text-center flex flex-col items-center gap-3.5 relative overflow-hidden group hover:border-indigo-500/20 transition-all duration-300">
    <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
    <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 group-hover:scale-105 group-hover:bg-indigo-500/25 transition-all duration-300">
      {icon}
    </div>
    <div className="space-y-1 relative z-10">
      <h4 className="text-xs font-bold text-slate-200">{title}</h4>
      <p className="text-[10px] text-slate-450 max-w-sm leading-relaxed font-light">{description}</p>
    </div>
    {actionText && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-1 relative z-10 px-4.5 py-2 text-[10px] font-bold text-white bg-indigo-650 hover:bg-indigo-600 rounded-xl transition-all cursor-pointer shadow-md shadow-indigo-600/10"
      >
        {actionText}
      </button>
    )}
  </div>
);

const LoadingSkeleton: React.FC<{ rows?: number }> = ({ rows = 3 }) => (
  <div className="space-y-4" aria-busy="true" aria-live="polite">
    <span className="sr-only">AI Career Coach is processing data...</span>
    <div className="h-14 w-full rounded-2xl shimmer-effect opacity-60" />
    <div className="flex justify-between items-center px-1">
      <div className="h-4 w-32 rounded shimmer-effect opacity-70" />
      <div className="h-4 w-16 rounded shimmer-effect opacity-70" />
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="bg-slate-900/10 border border-slate-900 rounded-2xl p-4.5 space-y-4 h-48 flex flex-col justify-between">
          <div className="flex justify-between items-center">
            <div className="h-4.5 w-28 rounded shimmer-effect opacity-80" />
            <div className="h-4 w-12 rounded shimmer-effect opacity-70" />
          </div>
          <div className="h-16 w-full rounded-xl shimmer-effect opacity-50" />
          <div className="h-3.5 w-full rounded shimmer-effect opacity-70" />
          <div className="flex gap-2">
            <div className="h-8.5 flex-grow rounded-lg shimmer-effect opacity-60" />
            <div className="h-8.5 flex-grow rounded-lg shimmer-effect opacity-60" />
          </div>
        </div>
      ))}
    </div>
  </div>
);

const AnalyticsCard: React.FC<{
  title: string;
  value: string | number;
  change?: string;
  isPositive?: boolean;
  subtext?: string;
  icon?: React.ReactNode;
}> = ({ title, value, change, isPositive = true, subtext, icon }) => (
  <div className="bg-slate-950 border border-slate-900 rounded-2xl p-4.5 flex flex-col justify-between gap-2.5 relative overflow-hidden group">
    <div className="absolute top-[-40px] right-[-40px] w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none group-hover:bg-indigo-500/10 transition-colors duration-500" />
    <div className="flex justify-between items-start">
      <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest leading-none">{title}</span>
      {icon && <div className="text-slate-500 group-hover:text-indigo-400 transition-colors duration-300 shrink-0">{icon}</div>}
    </div>
    <div className="space-y-1">
      <div className="flex items-baseline gap-2">
        <span className="text-lg font-black text-white font-mono">{value}</span>
        {change && (
          <span className={`text-[8.5px] font-bold ${isPositive ? 'text-emerald-450' : 'text-rose-400'}`}>
            {isPositive ? '▲' : '▼'} {change}
          </span>
        )}
      </div>
      {subtext && <p className="text-[9px] text-slate-400 leading-normal font-light">{subtext}</p>}
    </div>
  </div>
);

const ProgressCard: React.FC<{
  title: string;
  current: number;
  total: number;
  percentage: number;
  details?: string[];
}> = ({ title, current, total, percentage, details }) => (
  <div className="bg-slate-950 border border-slate-900 rounded-2xl p-4.5 space-y-3">
    <div className="flex justify-between items-center text-[10px]">
      <span className="font-bold text-slate-200">{title}</span>
      <span className="font-mono font-black text-indigo-400">{current}/{total} ({percentage}%)</span>
    </div>
    <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden flex">
      <div className="h-full bg-indigo-500 transition-all duration-500" style={{ width: `${percentage}%` }} />
    </div>
    {details && details.length > 0 && (
      <ul className="list-disc pl-3 text-[9px] text-slate-450 space-y-1 font-light leading-normal pt-1.5 border-t border-slate-900/40">
        {details.map((detail, idx) => <li key={idx}>{detail}</li>)}
      </ul>
    )}
  </div>
);

const RecommendationCard: React.FC<{
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  actionText?: string;
  onAction?: () => void;
}> = ({ title, description, impact, actionText, onAction }) => {
  const impactColors = 
    impact === 'high' ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' :
    impact === 'medium' ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' :
    'bg-slate-500/15 border-slate-550/20 text-slate-400';

  return (
    <div className="bg-slate-950 border border-slate-900 rounded-2xl p-4 flex flex-col justify-between gap-3 bg-gradient-to-b from-slate-950 to-slate-950/60 hover:border-slate-800 transition-all duration-300">
      <div className="space-y-1">
        <div className="flex justify-between items-start gap-3">
          <span className="text-[10px] font-bold text-slate-200">{title}</span>
          <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded border shrink-0 ${impactColors}`}>
            {impact} impact
          </span>
        </div>
        <p className="text-[9.5px] text-slate-400 leading-relaxed font-light">{description}</p>
      </div>
      {actionText && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="w-full flex items-center justify-center gap-1.5 h-8 text-[9px] font-bold text-white bg-indigo-600/95 hover:bg-indigo-600 rounded-xl transition-all cursor-pointer"
        >
          {actionText} <ChevronRight className="w-3 h-3" />
        </button>
      )}
    </div>
  );
};

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────

export function CareerCoach() {
  const { watch, setValue, getValues } = useFormContext<ResumeValues>();
  const toast = useToast();

  // Navigation module state
  const [activeModule, setActiveModule] = useState<ModuleId>('analytics');

  // Input states
  const [targetRole, setTargetRole] = useState<string>('');
  const [targetJD, setTargetJD] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Active module states
  const [roadmap, setRoadmap] = useState<CareerRoadmap | null>(null);
  const [skillGap, setSkillGap] = useState<SkillGap | null>(null);
  const [weeklyGoals, setWeeklyGoals] = useState<WeeklyGoalItem[] | null>(null);
  const [learningRecs, setLearningRecs] = useState<LearningRecommendation | null>(null);
  const [actionPlanHistory, setActionPlanHistory] = useState<ActionPlan[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const actionPlan = historyIndex >= 0 && historyIndex < actionPlanHistory.length ? actionPlanHistory[historyIndex] : null;
  const [salaryResult, setSalaryResult] = useState<{ min: number; median: number; max: number; currency: string; topSkills: string[]; tips: string[] } | null>(null);
  const [promoResult, setPromoResult] = useState<{ readiness: number; strengths: string[]; blockers: string[] } | null>(null);
  const [transitionResult, setTransitionResult] = useState<{ advice: string[]; strategy: string } | null>(null);
  
  // Interview state
  const [mockQuestions, setMockQuestions] = useState<string[] | null>(null);
  const [mockAnswers, setMockAnswers] = useState<string[]>(['', '', '']);
  const [mockEvaluation, setMockEvaluation] = useState<{ score: number; feedback: string; starCritique: string } | null>(null);
  const [starInput, setStarInput] = useState<string>('');
  const [starResult, setStarResult] = useState<{ situation: string; task: string; action: string; result: string; optimizedBullet: string } | null>(null);

  // Chat conversation state
  const chatHistory = watch('chatHistory' as any) || [];
  const [chatInput, setChatInput] = useState<string>('');
  const [streamingMessage, setStreamingMessage] = useState<string>('');
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Ignored / custom planner states
  const [ignoredLearnings, setIgnoredLearnings] = useState<string[]>([]);
  const [ignoredGoals, setIgnoredGoals] = useState<string[]>([]);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState<string>('');
  const [editDesc, setEditDesc] = useState<string>('');

  // AbortController refs
  const apiAbortRef = useRef<AbortController | null>(null);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      apiAbortRef.current?.abort();
    };
  }, []);

  // Auto scroll chat to bottom
  useEffect(() => {
    if (activeModule === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, streamingMessage, activeModule]);

  // Provider-agnostic analytics helper
  const logEvent = (name: string, payload: any = {}) => {
    const dataLayer = (window as any).dataLayer || [];
    dataLayer.push({ event: name, ...payload });
    console.log(`[Analytics] ${name}`, payload);
  };

  // Track module clicks
  const handleModuleChange = (modId: ModuleId) => {
    setActiveModule(modId);
    logEvent('career_module_opened', { moduleId: modId });
  };

  // ─── API DISPATCHERS ────────────────────────────────────────────────────────

  const fetchCareerData = async (type: string, payload: any = {}) => {
    apiAbortRef.current?.abort();
    apiAbortRef.current = new AbortController();
    const { signal } = apiAbortRef.current;

    setIsLoading(true);
    setError(null);
    const label = type.replace('-', ' ');
    const toastId = toast.loading(`Compiling AI ${label}...`);

    try {
      const resumeData = getValues();
      const response = await fetch('/api/ai?action=career-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          resumeData,
          targetRole: targetRole || resumeData?.personalInfo?.title || 'Senior Software Engineer',
          jobDescription: targetJD || '',
          ...payload
        }),
        signal
      });

      if (!response.ok) throw new Error(`HTTP error ${response.status}`);
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      toast.dismiss(toastId);
      toast.success(`${label.charAt(0).toUpperCase() + label.slice(1)} generated!`);
      return data;
    } catch (err: any) {
      if (err.name === 'AbortError') return null;
      console.error(err);
      const msg = !navigator.onLine 
        ? 'You are offline. Please verify network settings.' 
        : err.message || 'AI request failed.';
      setError(msg);
      toast.dismiss(toastId);
      toast.error(msg);
      return null;
    } finally {
      if (apiAbortRef.current?.signal === signal) setIsLoading(false);
    }
  };

  // 1. Skill Gap Audit
  const handleSkillGapAudit = async () => {
    const data = await fetchCareerData('skill-gap');
    if (data) {
      setSkillGap(data);
      logEvent('career_roadmap_generated', { type: 'skill-gap', score: data.score });
    }
  };

  // 2. Career Roadmap
  const handleRoadmapGenerate = async () => {
    const data = await fetchCareerData('roadmap');
    if (data) {
      setRoadmap(data);
      logEvent('career_roadmap_generated', { type: 'milestone-roadmap' });
    }
  };

  // 3. Goal Tracking
  const handleGoalsGenerate = async () => {
    const data = await fetchCareerData('goals');
    if (data) {
      setWeeklyGoals(data.goals || []);
      logEvent('career_progress_updated', { type: 'goals-fresh' });
    }
  };

  // 4. Learning recommendations
  const handleLearningGenerate = async () => {
    const data = await fetchCareerData('learning');
    if (data) {
      setLearningRecs(data);
    }
  };

  // 5. Action Plan (30-60-90)
  const handleActionPlanGenerate = async () => {
    const data = await fetchCareerData('action-plan');
    if (data) {
      const isRegen = actionPlanHistory.length > 0;
      setActionPlanHistory(prev => {
        const updated = [...prev, data];
        setHistoryIndex(updated.length - 1);
        return updated;
      });
      logEvent(isRegen ? 'action_plan_regenerated' : 'action_plan_generated', { score: data.confidenceScore });
    }
  };

  const handlePrevVersion = () => {
    if (historyIndex > 0) {
      setHistoryIndex(prev => prev - 1);
      logEvent('action_plan_previous_version', { newIndex: historyIndex - 1 });
    }
  };

  const handleNextVersion = () => {
    if (historyIndex < actionPlanHistory.length - 1) {
      setHistoryIndex(prev => prev + 1);
      logEvent('action_plan_next_version', { newIndex: historyIndex + 1 });
    }
  };

  const handleToggleTask = (phaseKey: 'plan30' | 'plan60' | 'plan90', taskIndex: number) => {
    setActionPlanHistory(prev =>
      prev.map((plan, idx) => {
        if (idx !== historyIndex) return plan;
        const phase = plan[phaseKey];
        const updatedTasks = phase.tasks.map((task, tIdx) => {
          if (tIdx !== taskIndex) return task;
          return { ...task, completed: !task.completed };
        });
        return {
          ...plan,
          [phaseKey]: {
            ...phase,
            tasks: updatedTasks
          }
        };
      })
    );
  };

  const handleCopyActionPlan = () => {
    if (!actionPlan) return;
    const formatPhase = (title: string, phase: ActionPlanPhase) => {
      const milestonesStr = phase.milestones.map((m: string | ActionPlanMilestone) => typeof m === 'string' ? `* ${m}` : `* ${m.title} (${m.difficulty || 'moderate'}, ${m.priority || 'medium'} priority)`).join('\n');
      const tasksStr = phase.tasks.map((t: ActionPlanTask) => `- [${t.completed ? 'x' : ' '}] ${t.title} (${t.difficulty || 'moderate'}, ${t.priority || 'medium'} priority)`).join('\n');
      const focusAreasStr = phase.focusAreas.join(', ');
      const hoursStr = phase.estimatedHoursPerWeek ? `Estimated Hours/Week: ${phase.estimatedHoursPerWeek}` : '';
      const weeklyStr = phase.weeklySuggestions && phase.weeklySuggestions.length > 0 ? `Weekly suggestions:\n${phase.weeklySuggestions.map((w: string) => `  - ${w}`).join('\n')}` : '';

      return `### ${title}\n\nFocus Areas: ${focusAreasStr}\n${hoursStr}\n\nMilestones:\n${milestonesStr}\n\nTasks:\n${tasksStr}\n\n${weeklyStr}`;
    };

    const text = `30-60-90 Day Action Plan\nConfidence Score: ${actionPlan.confidenceScore || 'N/A'}%\n\nDisclaimer: AI recommendations are guidance only and do not guarantee interviews, promotions, offers, or career outcomes.\n\n${formatPhase('Days 1-30: Foundation', actionPlan.plan30)}\n\n${formatPhase('Days 31-60: Execution', actionPlan.plan60)}\n\n${formatPhase('Days 61-90: Leadership', actionPlan.plan90)}`;
    
    navigator.clipboard.writeText(text);
    toast.success('Action plan copied to clipboard!');
    logEvent('action_plan_exported', { format: 'copy' });
  };

  const handleDownloadTxtActionPlan = () => {
    if (!actionPlan) return;
    const formatPhase = (title: string, phase: ActionPlanPhase) => {
      const milestonesStr = phase.milestones.map((m: string | ActionPlanMilestone) => typeof m === 'string' ? `* ${m}` : `* ${m.title} (${m.difficulty || 'moderate'}, ${m.priority || 'medium'} priority)`).join('\n');
      const tasksStr = phase.tasks.map((t: ActionPlanTask) => `- [${t.completed ? 'x' : ' '}] ${t.title} (${t.difficulty || 'moderate'}, ${t.priority || 'medium'} priority)`).join('\n');
      const focusAreasStr = phase.focusAreas.join(', ');
      const hoursStr = phase.estimatedHoursPerWeek ? `Estimated Hours/Week: ${phase.estimatedHoursPerWeek}` : '';
      const weeklyStr = phase.weeklySuggestions && phase.weeklySuggestions.length > 0 ? `Weekly suggestions:\n${phase.weeklySuggestions.map((w: string) => `  - ${w}`).join('\n')}` : '';

      return `=== ${title} ===\nFocus Areas: ${focusAreasStr}\n${hoursStr}\n\nMilestones:\n${milestonesStr}\n\nTasks:\n${tasksStr}\n\n${weeklyStr}`;
    };

    const text = `30-60-90 Day Action Plan\nConfidence Score: ${actionPlan.confidenceScore || 'N/A'}%\n\nDisclaimer: AI recommendations are guidance only and do not guarantee interviews, promotions, offers, or career outcomes.\n\n${formatPhase('Days 1-30: Foundation', actionPlan.plan30)}\n\n${formatPhase('Days 31-60: Execution', actionPlan.plan60)}\n\n${formatPhase('Days 61-90: Leadership', actionPlan.plan90)}`;

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '30_60_90_action_plan.txt';
    link.click();
    URL.revokeObjectURL(url);
    logEvent('action_plan_exported', { format: 'txt' });
  };

  const handleDownloadMdActionPlan = () => {
    if (!actionPlan) return;
    const formatPhase = (title: string, phase: ActionPlanPhase) => {
      const milestonesStr = phase.milestones.map((m: string | ActionPlanMilestone) => typeof m === 'string' ? `- ${m}` : `- ${m.title} (\`${m.difficulty || 'moderate'}\`, \`${m.priority || 'medium'}\` priority)`).join('\n');
      const tasksStr = phase.tasks.map((t: ActionPlanTask) => `- [${t.completed ? 'x' : ' '}] ${t.title} (\`${t.difficulty || 'moderate'}\`, \`${t.priority || 'medium'}\` priority)`).join('\n');
      const focusAreasStr = phase.focusAreas.map((f: string) => `\`${f}\``).join(', ');
      const hoursStr = phase.estimatedHoursPerWeek ? `*Estimated Hours/Week: ${phase.estimatedHoursPerWeek}*` : '';
      const weeklyStr = phase.weeklySuggestions && phase.weeklySuggestions.length > 0 ? `#### Weekly Suggestions\n${phase.weeklySuggestions.map((w: string) => `- ${w}`).join('\n')}` : '';

      return `## ${title}\n\n**Focus Areas:** ${focusAreasStr}\n\n${hoursStr}\n\n### Milestones\n${milestonesStr}\n\n### Tasks\n${tasksStr}\n\n${weeklyStr}`;
    };

    const text = `# 30-60-90 Day Action Plan\n\n**Confidence Score:** ${actionPlan.confidenceScore || 'N/A'}%\n\n> **Disclaimer:** AI recommendations are guidance only and do not guarantee interviews, promotions, offers, or career outcomes.\n\n${formatPhase('Days 1-30: Foundation Phase', actionPlan.plan30)}\n\n${formatPhase('Days 31-60: Execution Phase', actionPlan.plan60)}\n\n${formatPhase('Days 61-90: Leadership Phase', actionPlan.plan90)}`;

    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '30_60_90_action_plan.md';
    link.click();
    URL.revokeObjectURL(url);
    logEvent('action_plan_exported', { format: 'md' });
  };

  // 6. Salary Benchmarking
  const handleSalaryGenerate = async () => {
    const data = await fetchCareerData('salary');
    if (data) {
      setSalaryResult(data);
    }
  };

  // 7. Promotion Readiness
  const handlePromoGenerate = async () => {
    const data = await fetchCareerData('promotion');
    if (data) {
      setPromoResult(data);
    }
  };

  // 8. Career Pivot Advice
  const handlePivotGenerate = async () => {
    const data = await fetchCareerData('transition');
    if (data) {
      setTransitionResult(data);
    }
  };

  // 9. STAR Bullet breakdown
  const handleStarGenerate = async () => {
    if (!starInput.trim()) return;
    const data = await fetchCareerData('star', { input: starInput });
    if (data) {
      setStarResult(data);
    }
  };

  // 10. Mock Interview questions
  const handleMockQuestionsGenerate = async () => {
    const data = await fetchCareerData('mock-questions');
    if (data) {
      setMockQuestions(data.questions || []);
      setMockAnswers(['', '', '']);
      setMockEvaluation(null);
      logEvent('career_chat_started', { mode: 'interview-simulation' });
    }
  };

  // 11. Mock Interview answers submit
  const handleMockEvaluateSubmit = async () => {
    const answersText = (mockQuestions || []).map((q, idx) => `Question: ${q}\nAnswer: ${mockAnswers[idx] || 'Not answered'}`).join('\n\n');
    const data = await fetchCareerData('mock-interview-evaluation', { input: answersText });
    if (data) {
      setMockEvaluation(data);
      logEvent('career_progress_updated', { type: 'mock-eval', score: data.score });
    }
  };

  // 12. Conversational streaming coach chat
  const handleSendChatMessageStream = async (messageText?: string) => {
    const textToSend = messageText || chatInput.trim();
    if (!textToSend || isChatLoading) return;

    if (!messageText) setChatInput('');
    logEvent('career_chat_started', { type: 'coach-chat' });

    const userTurn = { role: 'user', parts: textToSend };
    const currentHistory = getValues('chatHistory' as any) || [];
    const updatedHistory = [...currentHistory, userTurn];

    setValue('chatHistory' as any, updatedHistory, { shouldDirty: true });
    setIsChatLoading(true);
    setStreamingMessage('');

    try {
      const resumeData = getValues();
      const response = await fetch('/api/ai?action=chat-stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          history: currentHistory,
          resumeData
        })
      });

      if (!response.ok) throw new Error('Failed to stream response');
      if (!response.body) throw new Error('Readable stream not supported');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let done = false;
      let accumulatedText = '';

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          const chunk = decoder.decode(value);
          accumulatedText += chunk;
          setStreamingMessage(accumulatedText);
        }
      }

      const modelTurn = { role: 'model', parts: accumulatedText };
      setValue('chatHistory' as any, [...updatedHistory, modelTurn], { shouldDirty: true });
      setStreamingMessage('');
    } catch (err: any) {
      console.error('Chat streaming failed:', err);
      const errorTurn = {
        role: 'model',
        parts: 'Error: Connection lost. Failed to fetch coach response.'
      };
      setValue('chatHistory' as any, [...updatedHistory, errorTurn], { shouldDirty: true });
      setStreamingMessage('');
    } finally {
      setIsChatLoading(false);
    }
  };

  // ─── CHAT PARSING CARDS & HELPMATES ──────────────────────────────────────────

  const addSkillToResume = (category: 'technical' | 'soft', name: string) => {
    const field = category === 'technical' ? 'skills.technicalSkills' : 'skills.softSkills';
    const current = getValues(field as any) || [];
    if (!current.includes(name)) {
      setValue(field as any, [...current, name], { shouldDirty: true, shouldTouch: true });
      toast.success(`Added '${name}' to ${category} skills!`);
    } else {
      toast.info(`'${name}' is already listed.`);
    }
  };

  const getFieldLabel = (path: string): string => {
    if (path === 'personalInfo.summary') return 'Summary';
    if (path === 'personalInfo.title') return 'Title';
    
    const expMatch = path.match(/^workExperience\.(\d+)\.description$/);
    if (expMatch) return `Experience #${parseInt(expMatch[1]) + 1} Bullets`;
    
    return path;
  };

  const parseMessageContent = (content: string) => {
    let cleanText = content || '';
    const applyCards: { fieldPath: string; suggestedText: string }[] = [];
    let followUps: string[] = [];

    // Parse <follow_ups>["Q1", "Q2"]</follow_ups>
    const followUpRegex = /<follow_ups>([\s\S]*?)<\/follow_ups>/i;
    const followUpMatch = cleanText.match(followUpRegex);
    if (followUpMatch) {
      try {
        followUps = JSON.parse(followUpMatch[1].trim());
      } catch { /* Suppress error */ }
      cleanText = cleanText.replace(followUpRegex, '');
    }

    // Parse [APPLY:path]...[/APPLY]
    const applyRegex = /\[APPLY:([\w.]+)\]([\s\S]*?)\[\/APPLY\]/gi;
    let match;
    const tempText = cleanText;
    while ((match = applyRegex.exec(tempText)) !== null) {
      applyCards.push({ fieldPath: match[1], suggestedText: match[2] });
    }
    cleanText = cleanText.replace(/\[APPLY:[\w.]+\]([\s\S]*?)\[\/APPLY\]/gi, '$1');

    return { cleanText: cleanText.trim(), applyCards, followUps };
  };

  const renderFormattedMessage = (text: string) => {
    if (!text) return null;
    return text.split('\n\n').map((para, i) => {
      if (para.trim().startsWith('* ') || para.trim().startsWith('- ')) {
        const items = para.split(/\n[*-]\s+/).map(x => x.replace(/^[*-]\s+/, '').trim()).filter(Boolean);
        return (
          <ul key={i} className="list-disc pl-4 space-y-1 my-1.5 text-slate-350">
            {items.map((item, j) => <li key={j} className="leading-relaxed font-light">{item}</li>)}
          </ul>
        );
      }
      if (/^\d+\.\s+/.test(para.trim())) {
        const items = para.split(/\n\d+\.\s+/).map(x => x.replace(/^\d+\.\s+/, '').trim()).filter(Boolean);
        return (
          <ol key={i} className="list-decimal pl-4 space-y-1 my-1.5 text-slate-350">
            {items.map((item, j) => <li key={j} className="leading-relaxed font-light">{item}</li>)}
          </ol>
        );
      }
      if (para.trim().startsWith('#')) {
        const level = para.match(/^#+/)?.[0].length || 1;
        const cleanHeader = para.replace(/^#+\s+/, '').trim();
        const sizeClass = level === 1 ? 'text-xs font-black' : 'text-[10px] font-bold';
        return <div key={i} className={`${sizeClass} text-white mt-3 mb-1 block`}>{cleanHeader}</div>;
      }
      return <p key={i} className="mb-2 whitespace-pre-line leading-relaxed font-light text-slate-300">{para}</p>;
    });
  };

  // Starter recommendation analyzer
  const getSmartRecommendations = () => {
    const recs = [];
    const summary = watch('personalInfo.summary');
    const exp = watch('workExperience') || [];
    const skills = watch('skills.technicalSkills') || [];

    if (!summary) {
      recs.push({ title: 'Professional Profile', prompt: 'Draft a professional summary focusing on my technical strengths.', desc: 'Your resume lacks a summary statement.' });
    }
    if (exp.length > 0) {
      const hasMetrics = exp.some(item => /\d+%|\d+\s*years|\$\d+/i.test(item.description || ''));
      if (!hasMetrics) {
        recs.push({ title: 'Quantifiable Metrics', prompt: 'Analyze my experience bullet points and help me add specific achievements and metrics.', desc: 'Add achievements and numbers to increase response rates.' });
      }
    }
    if (skills.length === 0) {
      recs.push({ title: 'Populate Technical Skills', prompt: 'Draft a list of recommended technical skills matching my experience.', desc: 'Set up key tech stack terms for ATS parsing.' });
    }
    return recs;
  };

  const recommendations = getSmartRecommendations();

  // ─── MODULE NAVIGATION DEF ──────────────────────────────────────────────────

  const activeModules: ModuleDef[] = [
    { id: 'analytics', label: 'Progress Dashboard', icon: <BarChart3 className="w-3.5 h-3.5" />, category: 'core', description: 'Overview of profile scores, roadmap milestones, and checklists.' },
    { id: 'chat', label: 'AI Mentor Coach', icon: <MessageSquare className="w-3.5 h-3.5" />, category: 'core', description: 'Conversational assistant with streaming recommendations.' },
    { id: 'roadmap', label: 'Career Roadmap', icon: <Compass className="w-3.5 h-3.5" />, category: 'planning', description: 'Timeline roadmap targeting Month 1 to Month 12 phases.' },
    { id: 'action', label: '30-60-90 Day Plan', icon: <Clock className="w-3.5 h-3.5" />, category: 'planning', description: 'Personalized 30, 60, and 90-day readiness roadmaps.' },
    { id: 'skills', label: 'Skill Development', icon: <Target className="w-3.5 h-3.5" />, category: 'planning', description: 'Interactive skill audits, keyword match percentages, and gaps.' },
    { id: 'interview', label: 'Interview Preparation', icon: <HelpCircle className="w-3.5 h-3.5" />, category: 'coaching', description: 'Interactive mock interview panels and STAR achievement writers.' },
    { id: 'salary', label: 'Salary Insights', icon: <DollarSign className="w-3.5 h-3.5" />, category: 'insights', description: 'Compensation range visualizers and negotiation tips.' },
    { id: 'paths', label: 'Career Paths & Pivots', icon: <Briefcase className="w-3.5 h-3.5" />, category: 'planning', description: 'Promotion readiness checklist guides and pivot strategies.' },
    { id: 'trends', label: 'Industry Trends', icon: <TrendingUp className="w-3.5 h-3.5" />, category: 'insights', description: 'AI insights into tech market demand and hiring pipelines.' },
    { id: 'learning', label: 'Learning Planner', icon: <BookOpen className="w-3.5 h-3.5" />, category: 'insights', description: 'Aggregated course recommendations and certification courses.' },
    { id: 'goals', label: 'Weekly Planner', icon: <Calendar className="w-3.5 h-3.5" />, category: 'core', description: 'Checklist goals dynamically drafted to organize priorities.' }
  ];

  const futureModules: ModuleDef[] = [
    { id: 'mock-adv', label: 'AI Mock Interview Pro', icon: <Lock className="w-3 h-3" />, category: 'future', description: 'Voice-enabled AI roleplay and real-time audio responses.' },
    { id: 'negotiate', label: 'Salary Negotiation Agent', icon: <Lock className="w-3 h-3" />, category: 'future', description: 'Interactive negotiator roleplay simulating enterprise offers.' },
    { id: 'learning-roadmap', label: 'Learning Roadmap Gen', icon: <Lock className="w-3 h-3" />, category: 'future', description: 'Custom step-by-step upskilling timelines with lesson plans.' },
    { id: 'weekly-planner', label: 'Weekly Career Planner', icon: <Lock className="w-3 h-3" />, category: 'future', description: 'Calendar syncing of job applications and learning slots.' },
    { id: 'timeline-imp', label: 'Resume Upgrade Timeline', icon: <Lock className="w-3 h-3" />, category: 'future', description: 'Visual version audits showing resume metric improvements.' },
    { id: 'ind-insights', label: 'Regional Job Insights', icon: <Lock className="w-3 h-3" />, category: 'future', description: 'Localized pay maps and city-by-city salary trends.' },
    { id: 'linkedin-opt', label: 'LinkedIn Profile Auditor', icon: <Lock className="w-3 h-3" />, category: 'future', description: 'Scrape-free visual tips to design your LinkedIn headline.' },
    { id: 'portfolio', label: 'Portfolio Advisor', icon: <Lock className="w-3 h-3" />, category: 'future', description: 'Interactive evaluation of GitHub or project landing pages.' },
    { id: 'network', label: 'Cold Email Script Prep', icon: <Lock className="w-3 h-3" />, category: 'future', description: 'Custom message generator for reaching out on LinkedIn.' },
    { id: 'job-track', label: 'Job Search Pipeline', icon: <Lock className="w-3 h-3" />, category: 'future', description: 'Kanban tracking board synced directly with resume versions.' },
    { id: 'habit', label: 'Habit Builder Tracker', icon: <Lock className="w-3 h-3" />, category: 'future', description: 'Streaks tracking for daily applications and skill cards.' },
    { id: 'productivity', label: 'Productivity Coach', icon: <Lock className="w-3 h-3" />, category: 'future', description: 'Timeboxing tools to schedule interview preparations.' },
    { id: 'certs', label: 'Certification Planner', icon: <Lock className="w-3 h-3" />, category: 'future', description: 'Exam preparation checklists for AWS, GCP, and Azure.' },
    { id: 'lead', label: 'Leadership Coaching', icon: <Lock className="w-3 h-3" />, category: 'future', description: 'Management simulation prompts and resolution tactics.' },
    { id: 'branding', label: 'Personal Brand Assistant', icon: <Lock className="w-3 h-3" />, category: 'future', description: 'Tailored content calendar for posting technical updates.' }
  ];

  // ─── RENDERS WORKSPACE PANELS ───────────────────────────────────────────────

  // Render 1: Progress Analytics Dashboard
  const renderAnalyticsDashboard = () => {
    const totalGoals = weeklyGoals?.length || 0;
    const completedGoals = weeklyGoals?.filter(g => g.completed).length || 0;
    const goalsPct = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

    const skillScore = skillGap?.score || 0;
    const interviewScore = mockEvaluation?.score || 0;

    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-6">
        <SectionHeader title="Progress Dashboard" description="Unified view of your active milestones, scores, and coaching metrics." />
        
        {/* Core parameters configuration */}
        <div className="space-y-3.5 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-350 flex items-center gap-1.5">
            <Target className="w-4 h-4 text-indigo-400" /> Goal Setting
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label htmlFor="target-role" className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Target Role</label>
              <input
                id="target-role"
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="e.g. Senior Staff Engineer"
                className="w-full bg-slate-950 border border-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-600 focus:outline-none font-light"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="target-jd" className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Job Description (Optional)</label>
              <textarea
                id="target-jd"
                value={targetJD}
                onChange={(e) => setTargetJD(e.target.value)}
                rows={2}
                placeholder="Paste target job spec to align keywords and evaluations..."
                className="w-full bg-slate-950 border border-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/30 rounded-xl p-3 text-xs text-white placeholder-slate-600 focus:outline-none leading-relaxed font-light resize-none"
              />
            </div>
          </div>
        </div>

        {/* Analytics Numeric Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <AnalyticsCard title="Match Rating" value={skillScore ? `${skillScore}%` : 'N/A'} change={skillScore ? '6%' : undefined} icon={<Target className="w-4 h-4" />} subtext="Skill match percentage" />
          <AnalyticsCard title="Mock Rating" value={interviewScore ? `${interviewScore}%` : 'N/A'} isPositive={interviewScore >= 80} icon={<Award className="w-4 h-4" />} subtext="Interview delivery rating" />
          <AnalyticsCard title="Planner Goals" value={`${completedGoals}/${totalGoals}`} change={goalsPct ? `+${goalsPct}%` : undefined} icon={<ListChecks className="w-4 h-4" />} subtext="Weekly tasks resolved" />
          <AnalyticsCard title="Roadmap Milestones" value={roadmap ? '3 Stages' : 'Pending'} icon={<Compass className="w-4 h-4" />} subtext="Current, Next, & Long-Term" />
        </div>

        {/* Progress details group */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ProgressCard
            title="Weekly Priorities Checklist"
            current={completedGoals}
            total={totalGoals}
            percentage={goalsPct}
            details={weeklyGoals?.map(g => `${g.completed ? '✓' : '•'} ${g.title}`) || ['No active weekly goals generated. Generate a plan in the Weekly Planner module.']}
          />
          <ProgressCard
            title="Target Profile Setup"
            current={watch('personalInfo.summary') ? 1 : 0}
            total={1}
            percentage={watch('personalInfo.summary') ? 100 : 0}
            details={[
              watch('personalInfo.summary') ? '✓ Summary drafted successfully' : '• Summary missing',
              watch('personalInfo.linkedin') ? '✓ LinkedIn verified' : '• LinkedIn missing',
              (watch('skills.technicalSkills') || []).length > 0 ? `✓ ${(watch('skills.technicalSkills') || []).length} technical skills listed` : '• No skills registered'
            ]}
          />
        </div>

        {/* Quick Auditing Cards */}
        {recommendations.length > 0 && (
          <div className="space-y-3 pt-2">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">Core Profile Alerts</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {recommendations.map((rec, i) => (
                <RecommendationCard
                  key={i}
                  title={rec.title}
                  description={rec.desc}
                  impact="high"
                  actionText="Analyze in Mentor Chat"
                  onAction={() => {
                    handleModuleChange('chat');
                    handleSendChatMessageStream(rec.prompt);
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </motion.div>
    );
  };

  // Render 2: Conversational Chat Panel
  const renderChatPanel = () => {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col h-[calc(100vh-220px)] border border-slate-900 bg-slate-950/20 rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-2.5 border-b border-slate-900 bg-slate-900/10 flex items-center justify-between shrink-0 select-none">
          <span className="text-[9px] uppercase font-black tracking-widest text-slate-500">AI Career Coach Chat</span>
          <button
            type="button"
            onClick={() => {
              setValue('chatHistory' as any, [], { shouldDirty: true });
              setStreamingMessage('');
            }}
            className="text-[8.5px] font-bold text-slate-550 hover:text-white px-2 py-0.5 border border-slate-850 rounded bg-slate-950/60 cursor-pointer transition-colors"
          >
            Clear History
          </button>
        </div>

        {/* Chat message list */}
        <div className="flex-grow overflow-y-auto p-4 space-y-4 text-[10px] flex flex-col justify-start">
          {chatHistory.length === 0 && !streamingMessage ? (
            <div className="flex-grow flex flex-col justify-center items-center p-6 text-center space-y-4 my-auto select-none">
              <div className="flex items-center justify-center w-10 h-10 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                <Brain className="w-5 h-5 animate-pulse" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-[10px] font-black text-white uppercase tracking-wider">Interactive Mentor Chat</h4>
                <p className="text-[9.5px] text-slate-450 max-w-[280px] leading-relaxed font-light">
                  Ask career-related queries, get structural metrics feedback, or request bullet points editing directly.
                </p>
              </div>

              {/* Recommendations */}
              {recommendations.length > 0 && (
                <div className="p-3 bg-indigo-950/10 border border-indigo-500/15 rounded-2xl space-y-2 w-full text-left max-w-sm">
                  <span className="text-[8.5px] font-black text-indigo-400 uppercase block tracking-wider">Profile Recommendations</span>
                  <div className="flex flex-col gap-1.5">
                    {recommendations.slice(0, 2).map((rec, idx) => (
                      <div key={idx} className="flex justify-between items-center gap-2 p-2 bg-slate-950 border border-slate-900 rounded-xl text-[8.5px]">
                        <div className="space-y-0.5 min-w-0 flex-grow">
                          <span className="font-bold text-slate-200 block truncate">{rec.title}</span>
                          <span className="text-slate-500 font-light block truncate">{rec.desc}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSendChatMessageStream(rec.prompt)}
                          className="text-[8.5px] font-bold text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 px-2 py-0.5 rounded transition-all cursor-pointer shrink-0"
                        >
                          Draft
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              {chatHistory.map((msg: Message, idx: number) => {
                const parsed = parseMessageContent(msg.parts);
                const isUser = msg.role === 'user';
                return (
                  <div key={idx} className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed text-[9.5px] ${
                        isUser
                          ? 'bg-indigo-650 text-white font-medium rounded-tr-none shadow-sm'
                          : 'bg-slate-900/80 border border-slate-900 text-slate-200 font-light rounded-tl-none'
                      }`}
                    >
                      {isUser ? (
                        msg.parts
                      ) : (
                        <>
                          <div className="space-y-1.5">{renderFormattedMessage(parsed.cleanText)}</div>
                          
                          {/* Inline editable suggestion card */}
                          {parsed.applyCards.map((card, cardIdx) => (
                            <div key={cardIdx} className="mt-3 p-3 bg-indigo-950/20 border border-indigo-500/20 rounded-xl flex flex-col gap-2.5 animate-fade-in">
                              <div className="flex items-center justify-between border-b border-indigo-500/10 pb-1.5">
                                <span className="flex items-center gap-1.5 text-[8.5px] font-black uppercase tracking-wider text-indigo-400">
                                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                                  Apply changes to {getFieldLabel(card.fieldPath)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setValue(card.fieldPath as any, card.suggestedText, { shouldDirty: true, shouldTouch: true });
                                    toast.success(`Applied changes to ${getFieldLabel(card.fieldPath)}!`);
                                    logEvent('career_progress_updated', { type: 'applied-edit-chat', field: card.fieldPath });
                                  }}
                                  className="text-[8.5px] font-bold text-white bg-indigo-600 hover:bg-indigo-550 px-2 py-0.5 rounded transition-all cursor-pointer"
                                >
                                  Apply
                                </button>
                              </div>
                              <div className="text-[9px] text-slate-350 leading-relaxed font-light whitespace-pre-wrap max-h-32 overflow-y-auto pr-1">
                                {card.suggestedText.replace(/<[^>]*>/g, '')}
                              </div>
                            </div>
                          ))}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Streaming */}
              {streamingMessage && (
                <div className="flex justify-start animate-fade-in">
                  <div className="max-w-[85%] rounded-2xl rounded-tl-none px-3.5 py-2.5 bg-slate-900/80 border border-slate-900 text-slate-200 text-[9.5px] font-light">
                    <div className="space-y-1.5">
                      {renderFormattedMessage(parseMessageContent(streamingMessage).cleanText)}
                    </div>
                    <div className="inline-block w-1.5 h-3 bg-indigo-400 animate-pulse ml-0.5 align-middle" />
                  </div>
                </div>
              )}

              {/* Loader */}
              {isChatLoading && !streamingMessage && (
                <div className="flex justify-start animate-pulse">
                  <div className="bg-slate-900/80 border border-slate-900 rounded-2xl rounded-tl-none px-3.5 py-2.5 text-slate-400 flex items-center gap-1.5 font-light text-[9.5px]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                    AI Mentor is thinking...
                  </div>
                </div>
              )}
            </>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Input box */}
        <div className="p-3 border-t border-slate-900 bg-slate-900/10 shrink-0 flex gap-2">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSendChatMessageStream();
            }}
            disabled={isChatLoading}
            placeholder="Ask the Career Coach..."
            className="flex-grow bg-slate-950 border border-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/35 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-600 focus:outline-none disabled:opacity-50"
          />
          <button
            type="button"
            onClick={() => handleSendChatMessageStream()}
            disabled={isChatLoading || !chatInput.trim()}
            className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-550 text-white disabled:opacity-40 transition-all flex items-center justify-center cursor-pointer shadow-lg shadow-indigo-650/10"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </motion.div>
    );
  };

  // Render 3: Career Timeline Roadmap
  const renderRoadmap = () => {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <SectionHeader
          title="Career Roadmap Generator"
          description="A chronological, milestone-driven transition path to step up into your target role."
          actions={
            <button
              type="button"
              onClick={handleRoadmapGenerate}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-3.5 py-2 text-[10px] font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all cursor-pointer shadow-md shadow-indigo-600/10"
            >
              {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Compass className="w-3.5 h-3.5" />}
              {roadmap ? 'Re-generate Roadmap' : 'Generate Roadmap'}
            </button>
          }
        />

        {isLoading && <LoadingSkeleton rows={2} />}

        {error && (
          <div className="p-3.5 bg-rose-500/5 border border-rose-500/20 text-rose-400 rounded-xl text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!isLoading && !roadmap && (
          <EmptyStateCard
            icon={<Compass className="w-6 h-6" />}
            title="Create Custom Roadmap"
            description="Generate standard roadmap phases showing skills, mentoring goals, and study resources tailored to your resume."
            actionText="Generate Roadmap"
            onAction={handleRoadmapGenerate}
          />
        )}

        {!isLoading && roadmap && (
          <div className="space-y-6 animate-fade-in text-left">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Current Stage */}
              <div className="bg-slate-950 border border-slate-900 rounded-2xl p-5 relative overflow-hidden group hover:border-indigo-500/20 transition-all duration-300">
                <div className="absolute top-0 right-0 w-24 h-24 bg-slate-900 rounded-full blur-2xl pointer-events-none group-hover:bg-indigo-500/5" />
                <span className="text-[8px] font-black text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-full uppercase tracking-widest inline-block mb-3">
                  Current Stage
                </span>
                <h4 className="text-sm font-bold text-slate-100">{roadmap.currentStage?.title}</h4>
                <p className="text-[9.5px] text-slate-400 leading-relaxed font-light mt-1.5">
                  {roadmap.currentStage?.description}
                </p>
                {roadmap.currentStage?.tasks && roadmap.currentStage.tasks.length > 0 && (
                  <div className="mt-4 pt-3.5 border-t border-slate-900">
                    <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-2">Key Areas to Solidify</span>
                    <ul className="list-disc pl-3.5 text-[9.5px] text-slate-400 space-y-1 font-light leading-relaxed">
                      {roadmap.currentStage.tasks.map((task, tIdx) => <li key={tIdx}>{task}</li>)}
                    </ul>
                  </div>
                )}
              </div>

              {/* Next Stage */}
              <div className="bg-slate-950 border border-slate-900 rounded-2xl p-5 relative overflow-hidden group hover:border-indigo-500/20 transition-all duration-300">
                <div className="absolute top-0 right-0 w-24 h-24 bg-slate-900 rounded-full blur-2xl pointer-events-none group-hover:bg-indigo-500/5" />
                <span className="text-[8px] font-black text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full uppercase tracking-widest inline-block mb-3">
                  Next Stage
                </span>
                <h4 className="text-sm font-bold text-slate-100">{roadmap.nextStage?.title}</h4>
                <p className="text-[9.5px] text-slate-400 leading-relaxed font-light mt-1.5">
                  {roadmap.nextStage?.description}
                </p>
                {roadmap.nextStage?.tasks && roadmap.nextStage.tasks.length > 0 && (
                  <div className="mt-4 pt-3.5 border-t border-slate-900">
                    <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-2">Upskilling Priorities</span>
                    <ul className="list-disc pl-3.5 text-[9.5px] text-slate-400 space-y-1 font-light leading-relaxed">
                      {roadmap.nextStage.tasks.map((task, tIdx) => <li key={tIdx}>{task}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            {/* Long-Term Goal */}
            <div className="bg-gradient-to-br from-indigo-950/20 to-slate-950/80 border border-indigo-500/15 rounded-2xl p-5 relative overflow-hidden group hover:border-indigo-500/30 transition-all duration-300">
              <div className="absolute -right-12 -bottom-12 w-48 h-48 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="space-y-2">
                  <span className="text-[8px] font-black text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 rounded-full uppercase tracking-widest inline-block">
                    Long-Term Goal
                  </span>
                  <h4 className="text-sm font-black text-white">{roadmap.longTermGoal?.title}</h4>
                  <p className="text-[10px] text-slate-350 leading-relaxed font-light">
                    {roadmap.longTermGoal?.description}
                  </p>
                </div>
                <div className="md:w-1/2 md:border-l border-slate-900 md:pl-5 pt-3 md:pt-0 shrink-0">
                  <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block mb-1.5">Career Strategy</span>
                  <p className="text-[9.5px] text-slate-400 leading-relaxed font-light">
                    {roadmap.longTermGoal?.strategy}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    );
  };

  // Render 4: Skill Gaps Audit
  const renderSkillGap = () => {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <SectionHeader
          title="Skill Development Audit"
          description="Evaluate your resume profile keyword match ratio and identify critical competency omissions."
          actions={
            <button
              type="button"
              onClick={handleSkillGapAudit}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-3.5 py-2 text-[10px] font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all cursor-pointer shadow-md"
            >
              {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Target className="w-3.5 h-3.5" />}
              {skillGap ? 'Re-run Audit' : 'Audit Skills'}
            </button>
          }
        />

        {isLoading && <LoadingSkeleton rows={2} />}

        {!isLoading && !skillGap && (
          <EmptyStateCard
            icon={<Target className="w-6 h-6" />}
            title="Evaluate Profile Gaps"
            description="Analyzes technical and behavioral gaps vs your target specifications to index skills omissions."
            actionText="Audit Skills"
            onAction={handleSkillGapAudit}
          />
        )}

        {!isLoading && skillGap && (
          <div className="space-y-5 animate-fade-in text-left">
            <div className="p-4 bg-slate-900/30 border border-slate-900 rounded-2xl flex items-center gap-4 relative overflow-hidden">
              <div className="relative flex items-center justify-center w-12 h-12 rounded-full bg-slate-950 border border-indigo-500/40 shrink-0">
                <span className="text-xs font-black text-white font-mono">{skillGap.score}%</span>
              </div>
              <div className="space-y-0.5">
                <h4 className="text-[11px] font-bold text-slate-200">Competency Match Score</h4>
                <p className="text-[9.5px] text-slate-450 leading-relaxed font-light">
                  AI estimation of your current resume skills density compared against the requirements of the target profile.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {skillGap.gaps?.map((gap, idx) => {
                const typeColors =
                  gap.type === 'missing' ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' :
                  gap.type === 'high-demand' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                  'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';

                const impactColors =
                  gap.expectedImpact === 'high' ? 'text-rose-400' :
                  gap.expectedImpact === 'medium' ? 'text-amber-400' :
                  'text-slate-400';

                return (
                  <div key={idx} className="p-4 bg-slate-950 border border-slate-900 rounded-2xl space-y-3 flex flex-col justify-between hover:border-slate-800 transition-all duration-300">
                    <div className="space-y-2.5">
                      {/* Skill Header */}
                      <div className="flex justify-between items-start gap-2 border-b border-slate-900 pb-2">
                        <span className="font-bold text-slate-200 text-[10px]">{gap.skill}</span>
                        <div className="flex gap-1.5 shrink-0">
                          <span className={`text-[7px] uppercase px-1.5 py-0.5 rounded font-black border ${
                            gap.category === 'technical' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : 'bg-slate-500/15 text-slate-400 border-slate-900/10'
                          }`}>{gap.category}</span>
                          <span className={`text-[7px] uppercase px-1.5 py-0.5 rounded font-black border ${typeColors}`}>
                            {gap.type === 'high-demand' ? 'high demand' : gap.type}
                          </span>
                        </div>
                      </div>

                      {/* Why it Matters */}
                      <div className="space-y-0.5">
                        <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block">Why It Matters</span>
                        <p className="text-[9.5px] text-slate-400 leading-relaxed font-light">{gap.whyItMatters}</p>
                      </div>

                      {/* Where to Learn */}
                      <div className="space-y-0.5">
                        <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block">Where to Learn</span>
                        <p className="text-[9.5px] text-slate-350 leading-relaxed font-light flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-indigo-400 shrink-0" /> {gap.whereToLearn}
                        </p>
                      </div>
                    </div>

                    {/* Footer / Action */}
                    <div className="flex justify-between items-center pt-2.5 border-t border-slate-900/60 mt-1">
                      <span className="text-[8px] font-black text-slate-550 uppercase tracking-widest">
                        Expected Impact: <span className={`font-mono font-black ${impactColors}`}>{gap.expectedImpact}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => addSkillToResume(gap.category as any, gap.skill)}
                        className="text-[8.5px] font-black text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer transition-all"
                      >
                        + Add Skill
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>
    );
  };

  // Render 5: Goal checklist planner
  const renderGoals = () => {
    const activeGoalsList = weeklyGoals?.filter(g => !ignoredGoals.includes(g.id)) || [];
    const totalGoals = activeGoalsList.length;
    const completedGoals = activeGoalsList.filter(g => g.completed).length;
    const goalsPct = totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

    const handleAddGoal = () => {
      const newId = `goal-custom-${Date.now()}`;
      const newGoal: WeeklyGoalItem = {
        id: newId,
        title: 'Custom Goal',
        description: 'Goal description...',
        completed: false
      };
      setWeeklyGoals(prev => [newGoal, ...(prev || [])]);
      setEditingGoalId(newId);
      setEditTitle('Custom Goal');
      setEditDesc('Goal description...');
    };

    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 text-left">
        <SectionHeader
          title="Weekly Goals & Priorities"
          description="Actionable, editable planner items to map out and execute your upskilling objectives."
          actions={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAddGoal}
                className="flex items-center gap-1.5 px-3 py-2 text-[10px] font-bold text-indigo-400 border border-indigo-500/25 bg-indigo-500/5 hover:bg-indigo-550/10 rounded-xl transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Custom Goal
              </button>
              <button
                type="button"
                onClick={handleGoalsGenerate}
                disabled={isLoading}
                className="flex items-center gap-1.5 px-3.5 py-2 text-[10px] font-bold text-white bg-indigo-650 hover:bg-indigo-600 rounded-xl transition-all cursor-pointer shadow-md shadow-indigo-650/10"
              >
                {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Calendar className="w-3.5 h-3.5" />}
                {weeklyGoals ? 'Regenerate Suggestions' : 'Draft AI Goals'}
              </button>
            </div>
          }
        />

        {isLoading && <LoadingSkeleton rows={1} />}

        {!isLoading && activeGoalsList.length === 0 && (
          <EmptyStateCard
            icon={<Calendar className="w-6 h-6" />}
            title="Setup Weekly Plan"
            description="Generates standard actionable checklist items based on your experiences to build habit velocity."
            actionText="Draft AI Goals"
            onAction={handleGoalsGenerate}
          />
        )}

        {!isLoading && activeGoalsList.length > 0 && (
          <div className="p-4 bg-slate-900/20 border border-slate-900 rounded-2xl space-y-4 animate-fade-in">
            <div className="flex justify-between items-center border-b border-slate-900 pb-2">
              <span className="text-[10px] font-black uppercase text-indigo-400">Weekly checklist</span>
              <span className="text-[9px] text-slate-550 font-bold uppercase font-mono">
                {completedGoals} / {totalGoals} completed ({goalsPct}%)
              </span>
            </div>
            
            <div className="space-y-3">
              {activeGoalsList.map((g) => {
                const isEditing = editingGoalId === g.id;

                return (
                  <div
                    key={g.id}
                    className="p-4 bg-slate-950 border border-slate-900 rounded-xl hover:border-slate-800 transition-colors space-y-3"
                  >
                    {isEditing ? (
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <label className="text-[8px] uppercase font-black text-slate-500 tracking-wider block">Goal Title</label>
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-850 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[8px] uppercase font-black text-slate-500 tracking-wider block">Goal Description</label>
                          <textarea
                            value={editDesc}
                            onChange={(e) => setEditDesc(e.target.value)}
                            rows={2}
                            className="w-full bg-slate-900 border border-slate-855 rounded-lg p-2.5 text-[10px] text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 resize-none leading-relaxed"
                          />
                        </div>
                        <div className="flex gap-2 justify-end pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingGoalId(null);
                            }}
                            className="px-3 py-1.5 text-[9px] font-bold text-slate-400 bg-slate-900 hover:bg-slate-850 rounded-lg transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!editTitle.trim()) {
                                toast.error('Goal title cannot be empty.');
                                return;
                              }
                              setWeeklyGoals(prev =>
                                prev ? prev.map(item => item.id === g.id ? { ...item, title: editTitle, description: editDesc } : item) : null
                              );
                              setEditingGoalId(null);
                              toast.success('Goal updated successfully!');
                            }}
                            className="px-3 py-1.5 text-[9px] font-bold text-white bg-indigo-600 hover:bg-indigo-550 rounded-lg transition-colors cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={g.completed}
                            onChange={() => {
                              setWeeklyGoals(prev =>
                                prev ? prev.map(item => item.id === g.id ? { ...item, completed: !item.completed } : item) : null
                              );
                              logEvent('career_goal_completed', { goalId: g.id, completed: !g.completed });
                            }}
                            className="mt-1 accent-indigo-650 cursor-pointer rounded border-slate-800 bg-slate-950 text-indigo-600 focus:ring-indigo-500 shrink-0"
                          />
                          <div className="space-y-1 min-w-0">
                            <span className={`text-[11px] font-bold block ${g.completed ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                              {g.title}
                            </span>
                            <span className={`text-[9.5px] leading-relaxed block font-light ${g.completed ? 'line-through text-slate-550' : 'text-slate-400'}`}>
                              {g.description}
                            </span>
                          </div>
                        </div>

                        {/* Actions block */}
                        <div className="flex items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingGoalId(g.id);
                              setEditTitle(g.title);
                              setEditDesc(g.description);
                            }}
                            className="text-[9px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIgnoredGoals(prev => [...prev, g.id]);
                              toast.info(`Deleted goal: "${g.title}"`);
                            }}
                            className="text-[9px] font-bold text-rose-400 hover:text-rose-300 transition-colors cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>
    );
  };

  // Render 6: Salary benchmarking
  const renderSalary = () => {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <SectionHeader
          title="Salary & Compensation Insights"
          description="Analyze industry pay structures and access negotiation tips to leverage compensation discussions."
          actions={
            <button
              type="button"
              onClick={handleSalaryGenerate}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-3.5 py-2 text-[10px] font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all cursor-pointer shadow-md"
            >
              {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <DollarSign className="w-3.5 h-3.5" />}
              {salaryResult ? 'Update Estimates' : 'Estimate Pay'}
            </button>
          }
        />

        {isLoading && <LoadingSkeleton rows={1} />}

        {!isLoading && !salaryResult && (
          <EmptyStateCard
            icon={<DollarSign className="w-6 h-6" />}
            title="Benchmark Salary"
            description="Collects typical salary distribution brackets for target roles and outlines high-leverage negotiation tactics."
            actionText="Estimate Pay"
            onAction={handleSalaryGenerate}
          />
        )}

        {!isLoading && salaryResult && (
          <div className="p-4 bg-slate-900/20 border border-slate-900 rounded-2xl space-y-4 animate-fade-in">
            <div className="flex justify-between items-center border-b border-slate-900 pb-2">
              <h5 className="text-[10px] uppercase font-black tracking-widest text-indigo-400">Compensation Estimates</h5>
              <span className="text-[9px] font-black text-indigo-300">Currency: {salaryResult.currency || 'USD'}</span>
            </div>

            <div className="space-y-2 p-3.5 bg-slate-950 border border-slate-900 rounded-xl">
              <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest block">Annual Salary Range</span>
              <div className="flex justify-between text-[11px] font-black text-slate-200 mt-1 font-mono">
                <span>Min: {salaryResult.min?.toLocaleString()}</span>
                <span className="text-indigo-455">Median: {salaryResult.median?.toLocaleString()}</span>
                <span>Max: {salaryResult.max?.toLocaleString()}</span>
              </div>
              <div className="relative w-full h-2 bg-slate-900 rounded-full mt-2 overflow-hidden flex">
                <div className="h-full bg-slate-800/80 w-1/3 border-r border-slate-950" />
                <div className="h-full bg-indigo-500/80 w-1/3 border-r border-slate-950" />
                <div className="h-full bg-slate-800/80 w-1/3" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1.5">
                <span className="text-[8px] font-bold text-indigo-400 uppercase tracking-wide">High-Value Tech Skills</span>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {salaryResult.topSkills?.map((skill, idx) => (
                    <span key={idx} className="text-[8.5px] px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-400 font-semibold">{skill}</span>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5 border-t border-slate-900 md:border-t-0 md:border-l md:pl-4 pt-3.5 md:pt-0">
                <span className="text-[8px] font-bold text-amber-500 uppercase tracking-wide block">Negotiation Tips</span>
                <ul className="list-disc pl-3 text-[9.5px] text-slate-400 space-y-1 font-light leading-relaxed">
                  {salaryResult.tips?.map((tip, idx) => <li key={idx}>{tip}</li>)}
                </ul>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    );
  };

  // Render 7: Interview simulation prep
  const renderInterview = () => {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <SectionHeader title="Interview Simulation" description="Simulate interview scenarios, write structured responses, and compile achievements using STAR formats." />

        {/* STAR achievements generator */}
        <div className="p-4 bg-slate-900/20 border border-slate-900 rounded-2xl space-y-3.5">
          <h5 className="text-[10px] uppercase font-black tracking-widest text-indigo-400 border-b border-slate-900 pb-2 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" /> STAR achievement formatter
          </h5>
          <p className="text-[9px] text-slate-450 leading-relaxed font-light">
            Convert details of your accomplishments into standard Situation, Task, Action, and Result formats with a copyable bullet point.
          </p>
          <div className="space-y-2">
            <textarea
              value={starInput}
              onChange={(e) => setStarInput(e.target.value)}
              rows={2}
              placeholder="e.g. Optimized our frontend client API queries using React Query which increased page speed."
              className="w-full bg-slate-950 border border-slate-900 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/35 rounded-xl p-3 text-xs text-white placeholder-slate-655 focus:outline-none leading-relaxed font-light resize-none"
            />
            <button
              type="button"
              onClick={handleStarGenerate}
              disabled={isLoading || !starInput.trim()}
              className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-indigo-650 hover:bg-indigo-600 rounded-xl disabled:opacity-40 transition-all cursor-pointer"
            >
              Structure achievement
            </button>
          </div>

          {starResult && (
            <div className="mt-3 space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {[
                { label: 'Situation', text: starResult.situation, color: 'text-indigo-400' },
                { label: 'Task', text: starResult.task, color: 'text-purple-400' },
                { label: 'Action', text: starResult.action, color: 'text-amber-500' },
                { label: 'Result', text: starResult.result, color: 'text-emerald-450' }
              ].map((block, idx) => (
                <div key={idx} className="p-2.5 bg-slate-955 border border-slate-900 rounded-xl space-y-1">
                  <span className={`text-[8.5px] uppercase font-black tracking-wider ${block.color}`}>{block.label}</span>
                  <p className="text-[9.5px] text-slate-300 leading-normal font-light">{block.text}</p>
                </div>
              ))}
              <div className="p-3 bg-gradient-to-br from-indigo-950/20 to-slate-950/80 border border-indigo-500/20 rounded-xl space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-[8.5px] uppercase font-black text-indigo-400">Formatted Bullet Point</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(starResult.optimizedBullet);
                      toast.success('STAR Bullet copied!');
                    }}
                    className="text-[8px] font-black text-white bg-indigo-600 hover:bg-indigo-500 px-2 py-0.5 rounded transition-all cursor-pointer"
                  >
                    Copy bullet
                  </button>
                </div>
                <p className="text-[9.5px] text-slate-100 font-semibold leading-relaxed">&quot;{starResult.optimizedBullet}&quot;</p>
              </div>
            </div>
          )}
        </div>

        {/* Mock interview questions */}
        <div className="p-4 bg-slate-900/20 border border-slate-900 rounded-2xl space-y-4">
          <div className="flex justify-between items-center border-b border-slate-900 pb-2">
            <h5 className="text-[10px] uppercase font-black tracking-widest text-indigo-400">Mock simulation</h5>
            <button
              type="button"
              onClick={handleMockQuestionsGenerate}
              disabled={isLoading}
              className="px-3 py-1 text-[9px] font-bold text-white bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-xl transition-all cursor-pointer shrink-0"
            >
              {mockQuestions ? 'Reset Questions' : 'Generate questions'}
            </button>
          </div>

          {!mockQuestions && (
            <EmptyStateCard
              icon={<HelpCircle className="w-6 h-6" />}
              title="Practice interview"
              description="Drafts customized questions mapping to your target role to rehearse responses."
              actionText="Generate questions"
              onAction={handleMockQuestionsGenerate}
            />
          )}

          {mockQuestions && (
            <div className="space-y-4.5">
              {mockQuestions.map((q, idx) => (
                <div key={idx} className="p-3.5 bg-slate-950 border border-slate-900 rounded-xl space-y-2">
                  <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest block">Question {idx + 1}</span>
                  <p className="text-[10px] font-bold text-slate-200 leading-normal">{q}</p>
                  <textarea
                    value={mockAnswers[idx]}
                    onChange={(e) => {
                      const updated = [...mockAnswers];
                      updated[idx] = e.target.value;
                      setMockAnswers(updated);
                    }}
                    rows={2}
                    placeholder="Type your rehearsal answer here..."
                    className="w-full bg-slate-900 border border-slate-850 focus:border-indigo-500/50 rounded-xl p-2.5 text-[9.5px] text-white placeholder-slate-600 focus:outline-none leading-relaxed font-light resize-none"
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={handleMockEvaluateSubmit}
                disabled={isLoading || mockAnswers.every(ans => !ans.trim())}
                className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-550 rounded-xl disabled:opacity-40 transition-all cursor-pointer shadow-md"
              >
                Submit answers for evaluation
              </button>

              {mockEvaluation && (
                <div className="mt-4 pt-4 border-t border-slate-900 space-y-3.5 animate-fade-in">
                  <div className="flex justify-between items-center text-[9px] font-black uppercase">
                    <span className="text-emerald-450">Review summary</span>
                    <span>Rating: {mockEvaluation.score}/100</span>
                  </div>
                  <div className="p-3.5 bg-slate-950 border border-slate-900 rounded-xl space-y-1.5">
                    <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest block">AI Feedback</span>
                    <p className="text-[9.5px] text-slate-350 leading-relaxed font-light">{mockEvaluation.feedback}</p>
                  </div>
                  <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl space-y-1.5">
                    <span className="text-[8px] font-bold text-indigo-400 uppercase tracking-widest block">STAR critiquing advice</span>
                    <p className="text-[9.5px] text-slate-405 leading-relaxed font-light">{mockEvaluation.starCritique}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  // Render 8: Paths & pivots (promotion readiness & pivot strategies)
  const renderPaths = () => {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <SectionHeader title="Career Paths & Pivots" description="Evaluate promotion readiness milestones or draft transition repositioning strategies." />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Promo readiness */}
          <div className="space-y-4 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl flex flex-col justify-between">
            <div className="space-y-3">
              <h5 className="text-[10px] uppercase font-black tracking-widest text-indigo-400 border-b border-slate-900 pb-2">Promotion Readiness Check</h5>
              <p className="text-[9.5px] text-slate-450 leading-relaxed font-light">
                Analyze your current achievements list against leadership expectations.
              </p>
              {promoResult && (
                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                  <div className="flex items-center gap-2.5 p-2 bg-slate-950 border border-slate-900 rounded-xl">
                    <div className="text-center font-mono font-black text-sm bg-slate-900 border border-slate-800 px-2 py-1.5 rounded-lg text-indigo-400 shrink-0">
                      {promoResult.readiness}%
                    </div>
                    <span className="text-[9.5px] text-slate-350 leading-relaxed font-light">Readiness score matching leadership roles</span>
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-[8px] font-bold text-emerald-400 uppercase tracking-widest block">Demonstrated Strengths</span>
                    <ul className="list-disc pl-3.5 text-[9px] text-slate-400 space-y-0.5 font-light leading-normal">
                      {promoResult.strengths?.map((str, idx) => <li key={idx}>{str}</li>)}
                    </ul>
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-[8px] font-bold text-rose-455 uppercase tracking-widest block">Growth Areas / Blockers</span>
                    <ul className="list-disc pl-3.5 text-[9px] text-slate-400 space-y-0.5 font-light leading-normal">
                      {promoResult.blockers?.map((bl, idx) => <li key={idx}>{bl}</li>)}
                    </ul>
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={handlePromoGenerate}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-1 h-9 text-[10px] font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all cursor-pointer mt-2"
            >
              Analyze promotion readiness
            </button>
          </div>

          {/* Transition pivot strategy */}
          <div className="space-y-4 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl flex flex-col justify-between">
            <div className="space-y-3">
              <h5 className="text-[10px] uppercase font-black tracking-widest text-indigo-400 border-b border-slate-900 pb-2">Repositioning Pivot Strategy</h5>
              <p className="text-[9.5px] text-slate-450 leading-relaxed font-light">
                Draft rebranding tactics to shift focus onto transferrable engineering skills.
              </p>
              {transitionResult && (
                <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
                  <div className="p-3 bg-slate-950 border border-slate-900 rounded-xl text-[9.5px] text-indigo-300 leading-normal font-light whitespace-pre-wrap">
                    {transitionResult.strategy}
                  </div>
                  <div className="space-y-1">
                    <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest block">Actionable Pivot Advice</span>
                    <ul className="list-disc pl-3.5 text-[9.5px] text-slate-400 space-y-1 font-light leading-relaxed">
                      {transitionResult.advice?.map((adv, idx) => <li key={idx}>{adv}</li>)}
                    </ul>
                  </div>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={handlePivotGenerate}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-1 h-9 text-[10px] font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all cursor-pointer mt-2"
            >
              Draft pivot strategy
            </button>
          </div>
        </div>
      </motion.div>
    );
  };

  // Render 9: Industry trends
  const renderTrends = () => {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <SectionHeader title="Industry Market Trends" description="View typical technical stack demands, remote work distributions, and role listings velocity." />

        <div className="p-4 bg-slate-900/20 border border-slate-900 rounded-2xl space-y-4">
          <div className="flex justify-between items-center border-b border-slate-900 pb-2">
            <h5 className="text-[10px] uppercase font-black tracking-widest text-indigo-400">Market Insights</h5>
            <span className="text-[8.5px] font-bold text-emerald-450 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">Updated Live</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-3.5 bg-slate-955 border border-slate-900 rounded-xl space-y-2">
              <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest block">Role Demand Ratio</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-md font-black text-white">High</span>
                <span className="text-[9px] text-emerald-450">▲ +12% YoY</span>
              </div>
              <p className="text-[9.5px] text-slate-400 leading-normal font-light">Significant hiring demand noted across distributed systems engineering sectors.</p>
            </div>
            <div className="p-3.5 bg-slate-955 border border-slate-900 rounded-xl space-y-2">
              <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest block">Remote Availability</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-md font-black text-white">64%</span>
                <span className="text-[9px] text-slate-400 font-mono">Hybrid/Remote</span>
              </div>
              <p className="text-[9.5px] text-slate-400 leading-normal font-light">Hiring teams continue prioritizing location flexibility options.</p>
            </div>
            <div className="p-3.5 bg-slate-955 border border-slate-900 rounded-xl space-y-2">
              <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest block">Key Technology Drivers</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {['TypeScript', 'Next.js', 'PostgreSQL', 'Docker', 'AWS'].map((tag, i) => (
                  <span key={i} className="text-[8.5px] px-2 py-0.5 rounded-full bg-slate-900 border border-slate-850 text-slate-350 font-semibold">{tag}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="p-3 bg-slate-955 border border-slate-900 rounded-xl text-[9.5px] text-slate-405 leading-relaxed font-light">
            <strong className="text-indigo-400 block font-bold mb-0.5">Architects Overview Advice:</strong>
            Highlight database scalability indexes, concurrency paradigms, and cloud migration metrics to command high response rates in the current hiring cycle.
          </div>
        </div>
      </motion.div>
    );
  };

  // Render 10: Learning planner recommendations
  const renderLearning = () => {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 text-left">
        <SectionHeader
          title="Learning Recommendations"
          description="Upskilling paths structured into Beginner, Intermediate, and Advanced levels."
          actions={
            <button
              type="button"
              onClick={handleLearningGenerate}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-3.5 py-2 text-[10px] font-bold text-white bg-indigo-650 hover:bg-indigo-500 rounded-xl transition-all cursor-pointer shadow-md shadow-indigo-600/10"
            >
              {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BookOpen className="w-3.5 h-3.5" />}
              {learningRecs ? 'Reset Recommendations' : 'Suggest Studies'}
            </button>
          }
        />

        {isLoading && <LoadingSkeleton rows={1} />}

        {!isLoading && !learningRecs && (
          <EmptyStateCard
            icon={<BookOpen className="w-6 h-6" />}
            title="UPSKILL PLANNER"
            description="Collects training programs, advanced study materials, and certification courses to bridge keyword mismatches."
            actionText="Suggest Studies"
            onAction={handleLearningGenerate}
          />
        )}

        {!isLoading && learningRecs && (
          <div className="space-y-6 animate-fade-in text-left">
            {learningRecs.levels?.map((lvl, lvlIdx) => {
              const activeResources = lvl.resources?.filter(r => !ignoredLearnings.includes(r.title)) || [];
              if (activeResources.length === 0) return null;

              const levelColors =
                lvl.level === 'Beginner' ? 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20' :
                lvl.level === 'Intermediate' ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' :
                'text-rose-400 bg-rose-500/10 border-rose-500/20';

              return (
                <div key={lvlIdx} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className={`text-[8.5px] font-black uppercase px-2.5 py-0.5 rounded-full border ${levelColors}`}>
                      {lvl.level}
                    </span>
                    <span className="text-[9px] text-slate-550 font-bold">({activeResources.length} resources)</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {activeResources.map((rec, idx) => {
                      const badgeColors =
                        rec.type === 'Course' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25' :
                        rec.type === 'Certification' ? 'bg-purple-500/10 text-purple-400 border-purple-500/25' :
                        rec.type === 'Technology' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' :
                        'bg-amber-500/10 text-amber-400 border-amber-500/25';

                      return (
                        <div key={idx} className="p-4 bg-slate-955 border border-slate-900 rounded-2xl flex flex-col justify-between gap-3 relative group hover:border-slate-800 transition-all duration-300">
                          <div className="space-y-2">
                            <div className="flex justify-between items-start gap-2">
                              <span className={`text-[7px] uppercase font-bold px-2 py-0.5 rounded border shrink-0 ${badgeColors}`}>{rec.type}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setIgnoredLearnings(prev => [...prev, rec.title]);
                                  toast.info(`Ignored suggestion: "${rec.title}"`);
                                }}
                                className="text-[8px] font-black text-slate-500 hover:text-slate-350 transition-colors cursor-pointer"
                                title="Ignore suggestion"
                              >
                                Ignore
                              </button>
                            </div>
                            <h5 className="text-[10.5px] font-bold text-slate-200 leading-normal">{rec.title}</h5>
                            <p className="text-[9.5px] text-slate-400 leading-relaxed font-light">{rec.description}</p>
                          </div>
                          <span className="text-[8.5px] text-slate-555 block pt-1.5 border-t border-slate-900/40 font-light">Resource: {rec.platformOrResource}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            
            {learningRecs.levels?.every(lvl => (lvl.resources?.filter(r => !ignoredLearnings.includes(r.title)) || []).length === 0) && (
              <div className="text-center p-6 text-slate-550 text-[10px] font-light">
                All recommendations have been ignored. Click &apos;Reset Recommendations&apos; to restore them.
              </div>
            )}
          </div>
        )}
      </motion.div>
    );
  };

  // Render 11: 30-60-90 Day Action Plan
  const renderActionPlan = () => {
    const totalVersions = actionPlanHistory.length;
    const hasHistory = totalVersions > 0;

    return (
      <motion.div 
        initial={{ opacity: 0, y: 10 }} 
        animate={{ opacity: 1, y: 0 }} 
        className="space-y-6 text-left focus:outline-none"
        role="region"
        aria-label="30-60-90 Day Action Plan Module"
        tabIndex={0}
      >
        <SectionHeader
          title="30-60-90 Day Action Plan"
          description="A tactical, realistic execution checklist designed to accelerate your readiness for target opportunities."
          badge="Strategic"
          actions={
            <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Action plan dashboard tools">
              {hasHistory && (
                <div className="flex items-center gap-1 bg-slate-900/40 border border-slate-900 px-2.5 py-1 rounded-xl text-[9px] font-mono text-slate-400">
                  <button
                    type="button"
                    onClick={handlePrevVersion}
                    disabled={historyIndex === 0 || isLoading}
                    className="hover:text-white disabled:opacity-30 disabled:hover:text-slate-400 transition-colors cursor-pointer p-0.5"
                    aria-label="Previous version"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-1 select-none font-bold" aria-live="polite">V{historyIndex + 1}/{totalVersions}</span>
                  <button
                    type="button"
                    onClick={handleNextVersion}
                    disabled={historyIndex === totalVersions - 1 || isLoading}
                    className="hover:text-white disabled:opacity-30 disabled:hover:text-slate-400 transition-colors cursor-pointer p-0.5"
                    aria-label="Next version"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={handleActionPlanGenerate}
                disabled={isLoading}
                className="flex items-center gap-1.5 px-3.5 py-2 text-[10px] font-bold text-white bg-indigo-650 hover:bg-indigo-600 rounded-xl transition-all cursor-pointer shadow-md shadow-indigo-600/10"
                aria-label={hasHistory ? "Regenerate new action plan version" : "Generate action plan"}
              >
                {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Clock className="w-3.5 h-3.5" />}
                {hasHistory ? 'Regenerate Version' : 'Generate Action Plan'}
              </button>
            </div>
          }
        />

        {isLoading && <LoadingSkeleton rows={1} />}

        {!isLoading && !actionPlan && (
          <EmptyStateCard
            icon={<Clock className="w-6 h-6" />}
            title="PERSONALIZED ACTION PLAN"
            description="Create a 30-60-90 day milestone-driven roadmap containing task prioritizations, key focus areas, and skill goals."
            actionText="Generate Action Plan"
            onAction={handleActionPlanGenerate}
          />
        )}

        {!isLoading && actionPlan && (
          <div className="space-y-6 animate-fade-in text-left">
            {/* Metadata Bar: Export Options & Quality Indicator */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/10 border border-slate-900 rounded-2xl p-4">
              <div className="flex items-center gap-3">
                <span className="text-[9px] uppercase font-black text-slate-500 tracking-wider">AI Quality Score:</span>
                {(() => {
                  const score = actionPlan.confidenceScore ?? 80;
                  const scoreColor =
                    score >= 75 ? 'text-emerald-450 bg-emerald-500/10 border-emerald-500/20' :
                    score >= 50 ? 'text-amber-400 bg-amber-500/10 border-amber-500/20' :
                    'text-rose-400 bg-rose-500/10 border-rose-500/20';
                  return (
                    <span className={`text-[9.5px] font-black px-2.5 py-0.5 rounded-full border ${scoreColor}`}>
                      {score}% Confidence
                    </span>
                  );
                })()}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleCopyActionPlan}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-900 hover:border-slate-800 text-[9px] font-bold text-slate-300 hover:text-white transition-all cursor-pointer"
                  aria-label="Copy entire action plan text"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy Text
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTxtActionPlan}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-955 border border-slate-900 hover:border-slate-800 text-[9px] font-bold text-slate-300 hover:text-white transition-all cursor-pointer"
                  aria-label="Download action plan as a text file"
                >
                  <Download className="w-3.5 h-3.5" /> Export TXT
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMdActionPlan}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-955 border border-slate-900 hover:border-slate-800 text-[9px] font-bold text-slate-300 hover:text-white transition-all cursor-pointer"
                  aria-label="Download action plan as a markdown file"
                >
                  <Download className="w-3.5 h-3.5 text-indigo-400" /> Export MD
                </button>
              </div>
            </div>

            {/* Responsive Columns Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {(['plan30', 'plan60', 'plan90'] as const).map((phaseKey) => {
                const phase = actionPlan[phaseKey];
                const phaseTitle =
                  phaseKey === 'plan30' ? 'Days 1-30: Foundation' :
                  phaseKey === 'plan60' ? 'Days 31-60: Execution' :
                  'Days 61-90: Leadership';
                const badgeText =
                  phaseKey === 'plan30' ? 'Plan 30' :
                  phaseKey === 'plan60' ? 'Plan 60' :
                  'Plan 90';
                const badgeColors =
                  phaseKey === 'plan30' ? 'border-indigo-500/20 bg-indigo-500/5 text-indigo-400' :
                  phaseKey === 'plan60' ? 'border-purple-500/20 bg-purple-500/5 text-purple-400' :
                  'border-amber-500/20 bg-amber-500/5 text-amber-400';

                // Clamped hour commitment
                const hours = Math.max(1, Math.min(20, phase.estimatedHoursPerWeek || 8));

                return (
                  <div 
                    key={phaseKey} 
                    className="bg-slate-950 border border-slate-900 rounded-2xl p-4.5 space-y-4 hover:border-slate-800 transition-all duration-300 flex flex-col justify-between"
                  >
                    <div className="space-y-4">
                      {/* Header block */}
                      <div className="flex justify-between items-center border-b border-slate-900 pb-2">
                        <div className="space-y-0.5">
                          <h4 className="text-[10px] font-bold text-slate-200">{phaseTitle}</h4>
                          <span className="text-[8px] text-slate-500 font-light block">Commitment: {hours}h / week</span>
                        </div>
                        <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded border shrink-0 ${badgeColors}`}>
                          {badgeText}
                        </span>
                      </div>

                      {/* Focus Areas */}
                      {phase.focusAreas && phase.focusAreas.length > 0 && (
                        <div className="space-y-1">
                          <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block">Focus Areas</span>
                          <div className="flex flex-wrap gap-1">
                            {phase.focusAreas.map((area, idx) => (
                              <span key={idx} className="text-[8.5px] px-2 py-0.5 rounded-full bg-slate-900 border border-slate-850 text-slate-350 font-semibold">{area}</span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Milestones */}
                      {phase.milestones && phase.milestones.length > 0 && (
                        <div className="space-y-2">
                          <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block">Key Milestones</span>
                          <ul className="space-y-1.5" aria-label="Key milestones list">
                            {phase.milestones.map((milestone, idx) => {
                              const isObj = typeof milestone !== 'string';
                              const title = isObj ? milestone.title : milestone;
                              const difficulty = isObj ? milestone.difficulty : undefined;
                              const priority = isObj ? milestone.priority : undefined;

                              const diffColors =
                                difficulty === 'easy' ? 'text-emerald-450 bg-emerald-500/10 border-emerald-500/15' :
                                difficulty === 'challenging' ? 'text-rose-455 bg-rose-500/10 border-rose-500/15' :
                                'text-amber-400 bg-amber-500/10 border-amber-500/15';

                              const priorityColors =
                                priority === 'high' ? 'text-rose-400 font-black' :
                                priority === 'low' ? 'text-slate-550 font-light' :
                                'text-amber-400 font-medium';

                              return (
                                <li key={idx} className="text-[9.5px] text-slate-400 leading-normal font-light flex items-start justify-between gap-2 p-1.5 bg-slate-900/20 border border-slate-900/50 rounded-lg">
                                  <span>{title}</span>
                                  {isObj && (
                                    <div className="flex gap-1 shrink-0 select-none">
                                      {priority && (
                                        <span className={`text-[6.5px] uppercase font-bold px-1 rounded ${priorityColors}`}>
                                          {priority}
                                        </span>
                                      )}
                                      {difficulty && (
                                        <span className={`text-[6.5px] uppercase font-bold px-1 rounded border ${diffColors}`}>
                                          {difficulty}
                                        </span>
                                      )}
                                    </div>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}

                      {/* Tasks */}
                      {phase.tasks && phase.tasks.length > 0 && (
                        <div className="space-y-2">
                          <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest block">Execution Tasks</span>
                          <ul className="space-y-1.5" aria-label="Action tasks checklist">
                            {phase.tasks.map((task, idx) => {
                              const isCompleted = !!task.completed;
                              const diffColors =
                                task.difficulty === 'easy' ? 'text-emerald-450 bg-emerald-500/10 border-emerald-500/15' :
                                task.difficulty === 'challenging' ? 'text-rose-455 bg-rose-500/10 border-rose-500/15' :
                                'text-amber-400 bg-amber-500/10 border-amber-500/15';

                              const priorityColors =
                                task.priority === 'high' ? 'text-rose-400 font-bold' :
                                task.priority === 'low' ? 'text-slate-550' :
                                'text-amber-400';

                              return (
                                <li key={idx} className="p-2 bg-slate-955 border border-slate-900 rounded-xl flex items-start justify-between gap-2.5 hover:border-slate-800 transition-colors">
                                  <div className="flex items-start gap-2 min-w-0">
                                    <input
                                      type="checkbox"
                                      checked={isCompleted}
                                      onChange={() => handleToggleTask(phaseKey, idx)}
                                      className="mt-0.5 accent-indigo-650 cursor-pointer rounded border-slate-800 bg-slate-950 text-indigo-600 focus:ring-indigo-500 shrink-0"
                                      aria-label={`Mark task completed: ${task.title}`}
                                    />
                                    <span className={`text-[9.5px] leading-relaxed block ${isCompleted ? 'line-through text-slate-550 font-light' : 'text-slate-300 font-medium'}`}>
                                      {task.title}
                                    </span>
                                  </div>
                                  <div className="flex flex-col gap-0.5 items-end shrink-0 select-none">
                                    {task.priority && (
                                      <span className={`text-[6.5px] uppercase font-bold ${priorityColors}`}>
                                        {task.priority}
                                      </span>
                                    )}
                                    {task.difficulty && (
                                      <span className={`text-[6px] uppercase px-1 py-0.5 rounded border leading-none mt-0.5 ${diffColors}`}>
                                        {task.difficulty}
                                      </span>
                                    )}
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      )}

                      {/* Optional Weekly Breakdown */}
                      {phase.weeklySuggestions && phase.weeklySuggestions.length > 0 && (
                        <div className="space-y-1.5 pt-1.5 border-t border-slate-900/60">
                          <span className="text-[8px] font-black text-slate-555 uppercase tracking-widest block">Weekly Suggestions</span>
                          <ul className="list-disc pl-3.5 text-[9px] text-slate-450 space-y-1 font-light leading-relaxed">
                            {phase.weeklySuggestions.map((suggestion, idx) => (
                              <li key={idx}>{suggestion}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Prominent Outcomes Disclaimer Footer */}
            <div 
              className="p-4 bg-slate-900/20 border border-indigo-500/10 rounded-2xl text-[9.5px] text-slate-450 leading-relaxed font-light flex items-start gap-2.5 shadow-sm"
              role="note"
              aria-label="Outcomes disclaimer"
            >
              <ShieldCheck className="w-4.5 h-4.5 text-indigo-500/40 shrink-0 mt-0.5" />
              <span>
                <strong>Disclaimer:</strong> AI recommendations are guidance only and do not guarantee interviews, promotions, offers, or career outcomes. Outcomes are subject to candidate execution, personal effort, and external employment market conditions.
              </span>
            </div>
          </div>
        )}
      </motion.div>
    );
  };

  const renderActiveModuleContent = () => {
    switch (activeModule) {
      case 'analytics': return renderAnalyticsDashboard();
      case 'chat': return renderChatPanel();
      case 'roadmap': return renderRoadmap();
      case 'skills': return renderSkillGap();
      case 'interview': return renderInterview();
      case 'salary': return renderSalary();
      case 'paths': return renderPaths();
      case 'trends': return renderTrends();
      case 'learning': return renderLearning();
      case 'goals': return renderGoals();
      case 'action': return renderActionPlan();
      default: return null;
    }
  };

  // ─── RENDERS MAIN LAYOUT ────────────────────────────────────────────────────

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 p-1 min-h-[calc(100vh-190px)] font-sans text-slate-300">
      
      {/* LEFT SIDEBAR NAVIGATION PANEL */}
      <div className="lg:col-span-1 flex flex-col gap-5 select-none shrink-0">
        
        {/* Active Core Modules */}
        <div className="space-y-2">
          <span className="text-[8px] font-black tracking-widest text-slate-500 uppercase px-3 block">Dashboard Modules</span>
          <nav className="flex flex-col gap-1" aria-label="Career Coach Navigation">
            {activeModules.map((mod) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => handleModuleChange(mod.id as ModuleId)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                  activeModule === mod.id
                    ? 'bg-indigo-600/10 border-indigo-500/30 text-white font-semibold'
                    : 'bg-transparent border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-900/20'
                }`}
                aria-pressed={activeModule === mod.id}
              >
                <span className={activeModule === mod.id ? 'text-indigo-400' : 'text-slate-500'}>{mod.icon}</span>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold block leading-none">{mod.label}</span>
                  <span className="text-[7.5px] text-slate-500 leading-normal block truncate mt-0.5">{mod.description}</span>
                </div>
              </button>
            ))}
          </nav>
        </div>

        {/* Locked / Future Modules */}
        <div className="space-y-2 pt-2 border-t border-slate-900">
          <span className="text-[8px] font-black tracking-widest text-slate-500 uppercase px-3 block">Future Capabilities Add-ons</span>
          <div className="flex flex-col gap-1.5 opacity-60">
            {futureModules.slice(0, 5).map((mod, i) => (
              <div
                key={i}
                className="flex items-center gap-3 px-3 py-2 border border-slate-950 bg-slate-950/25 rounded-xl text-left select-none relative overflow-hidden"
              >
                <span className="text-slate-600">{mod.icon}</span>
                <div className="min-w-0">
                  <span className="text-[9.5px] font-bold text-slate-500 block leading-none">{mod.label}</span>
                  <span className="text-[7.5px] text-slate-600 leading-normal block truncate mt-0.5">{mod.description}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* RIGHT WORKSPACE DISPLAY CONTENT */}
      <div className="lg:col-span-3 bg-slate-950/25 border border-slate-900 rounded-3xl p-5 relative overflow-hidden min-h-[500px]">
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none" />
        
        <AnimatePresence mode="wait">
          <div className="h-full">
            {renderActiveModuleContent()}
          </div>
        </AnimatePresence>
      </div>

    </div>
  );
}
