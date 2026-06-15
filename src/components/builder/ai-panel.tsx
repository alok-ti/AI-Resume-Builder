'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useFormContext } from 'react-hook-form';
import { ResumeValues } from '@/types/resume-schema';
import { useParams } from 'next/navigation';
import { createCoverLetter } from '@/app/dashboard/cover-letter-actions';
import {
  Sparkles,
  Loader2,
  Check,
  Brain,
  Briefcase,
  AlertCircle,
  Copy,
  Plus,
  Send,
  MessageSquare,
  FileText,
  TrendingUp,
  X,
  RefreshCw,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
  Target,
  Download,
  Save,
  Undo,
  CalendarDays
} from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import { TailorPanel } from '@/components/builder/tailor-panel';
import { CareerGapAdvisor } from '@/components/builder/CareerGapAdvisor';
import { CareerCoach } from '@/components/builder/CareerCoach';


type TabType = 'copilot' | 'ats' | 'skill-gap' | 'tailor' | 'coverletter' | 'chat' | 'interview' | 'repair' | 'rewriter' | 'gap-advisor';

interface Message {
  role: 'user' | 'model';
  parts: string;
}

// Helper to extract plain-text bullet points from HTML
const extractBullets = (htmlDescription: string): string[] => {
  if (!htmlDescription) return [];
  // Find all <li>...</li> occurrences
  const matches = htmlDescription.match(/<li[^>]*>([\s\S]*?)<\/li>/g);
  if (matches) {
    return matches.map(m => m.replace(/<[^>]*>/g, '').trim()).filter(Boolean);
  }
  // Fallback: strip tags and return as single item
  const clean = htmlDescription.replace(/<[^>]*>/g, '').trim();
  return clean ? [clean] : [];
};

interface AIPanelProps {
  onSaveTailoredVersion?: (tailoredData: Partial<ResumeValues>, label: string) => void;
  activeSection?: string;
}

export function AIPanel({ onSaveTailoredVersion, activeSection }: AIPanelProps = {}) {
  const { setValue, getValues, watch } = useFormContext<ResumeValues>();
  const toast = useToast();
  const params = useParams();
  const resumeId = params?.resumeId as string;
  
  // Tab State
  const [activeTab, setActiveTab] = useState<TabType>('chat');

  // Premium Experience Bullet Rewriter States
  const [selectedRewriteExpIdx, setSelectedRewriteExpIdx] = useState<number>(0);
  const [selectedRewriteBulletIdx, setSelectedRewriteBulletIdx] = useState<number>(0);
  
  interface BulletRewriteResponse {
    originalScore: number;
    actionOriented: { text: string; explanation: string; confidence: 'high' | 'medium' | 'low'; score: number };
    quantified: { text: string; explanation: string; confidence: 'high' | 'medium' | 'low'; score: number };
    concise: { text: string; explanation: string; confidence: 'high' | 'medium' | 'low'; score: number };
    atsOptimized: { text: string; explanation: string; confidence: 'high' | 'medium' | 'low'; score: number };
  }

  const [rewriteSuggestions, setRewriteSuggestions] = useState<BulletRewriteResponse | null>(null);
  
  const [editedSuggestions, setEditedSuggestions] = useState<{
    actionOriented: string;
    quantified: string;
    concise: string;
    atsOptimized: string;
  }>({ actionOriented: '', quantified: '', concise: '', atsOptimized: '' });
  
  const [rewriteHistory, setRewriteHistory] = useState<BulletRewriteResponse[]>([]);
  const [rewriteHistoryIdx, setRewriteHistoryIdx] = useState<number>(-1);
  const [rewriteCache, setRewriteCache] = useState<Record<string, { suggestions: BulletRewriteResponse; createdAt: number }>>({});
  
  const [bulletUndoStack, setBulletUndoStack] = useState<string[]>([]);
  const [isRewriteLoading, setIsRewriteLoading] = useState<boolean>(false);
  const [rewriteError, setRewriteError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Clean up any pending fetch on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const handleRewriteBullet = async (bypassCache = false) => {
    const exp = workExperience[selectedRewriteExpIdx];
    if (!exp) return;
    const bullets = extractBullets(exp.description || '');
    const currentBulletText = bullets[selectedRewriteBulletIdx] || '';
    if (!currentBulletText.trim()) {
      toast.error('Select a valid bullet point to optimize.');
      return;
    }

    // Abort active fetch request if any
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();
    const { signal } = abortControllerRef.current;

    setIsRewriteLoading(true);
    setRewriteError(null);

    // Analytics hook
    console.log('bullet_rewrite_generated', { bullet: currentBulletText });

    // Check cache: must be less than 30 minutes old
    const now = Date.now();
    if (!bypassCache && rewriteCache[currentBulletText]) {
      const cacheEntry = rewriteCache[currentBulletText];
      if (now - cacheEntry.createdAt < 30 * 60 * 1000) {
        const cached = cacheEntry.suggestions;
        setRewriteSuggestions(cached);
        setEditedSuggestions({
          actionOriented: cached.actionOriented.text,
          quantified: cached.quantified.text,
          concise: cached.concise.text,
          atsOptimized: cached.atsOptimized.text,
        });
        
        // Push into history stack
        setRewriteHistory(prev => {
          const nextHist = [...prev, cached];
          setRewriteHistoryIdx(nextHist.length - 1);
          return nextHist;
        });
        setIsRewriteLoading(false);
        toast.success('Loaded optimization suggestions from cache!');
        return;
      }
    }

    const loaderToastId = toast.loading('Generating premium AI suggestions...');
    try {
      const response = await fetch('/api/ai?action=bullet-rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bullet: currentBulletText,
          position: exp.position || 'Software Engineer',
          company: exp.company || 'Company'
        }),
        signal
      });
      
      const data = await response.json();
      if (data.error) throw new Error(data.error);

      // Save to cache with createdAt timestamp
      setRewriteCache(prev => ({
        ...prev,
        [currentBulletText]: { suggestions: data, createdAt: now }
      }));
      
      setRewriteSuggestions(data);
      setEditedSuggestions({
        actionOriented: data.actionOriented.text,
        quantified: data.quantified.text,
        concise: data.concise.text,
        atsOptimized: data.atsOptimized.text,
      });

      // Update history stack
      setRewriteHistory(prev => {
        const nextHist = [...prev, data];
        setRewriteHistoryIdx(nextHist.length - 1);
        return nextHist;
      });

      toast.dismiss(loaderToastId);
      toast.success('Fresh suggestions generated successfully!');
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log('Bullet rewrite request aborted.');
        return;
      }
      console.error(err);
      const isJsonError = err.message && (err.message.includes('JSON') || err.message.includes('Unexpected token'));
      const errorMsg = isJsonError ? 'Failed to parse AI suggestions response.' : (err.message || 'Unable to generate suggestions due to a network issue.');
      setRewriteError(errorMsg);
      toast.dismiss(loaderToastId);
      toast.error(errorMsg);
    } finally {
      if (abortControllerRef.current?.signal === signal) {
        setIsRewriteLoading(false);
      }
    }
  };

  const handleRegenerateSuggestions = async () => {
    // Analytics hook
    console.log('bullet_rewrite_regenerated');
    await handleRewriteBullet(true);
  };

  const handleAcceptRewriteBullet = (suggestedText: string) => {
    const exp = workExperience[selectedRewriteExpIdx];
    if (!exp) return;
    const bullets = extractBullets(exp.description || '');
    if (bullets.length === 0) return;

    const originalBullet = bullets[selectedRewriteBulletIdx];
    
    // Push original to the multi-level undo stack
    setBulletUndoStack(prev => [...prev, originalBullet]);

    // Update form state
    bullets[selectedRewriteBulletIdx] = suggestedText;
    const formattedHtml = `<ul>${bullets.map(b => `<li>${b}</li>`).join('')}</ul>`;
    setValue(`workExperience.${selectedRewriteExpIdx}.description`, formattedHtml, {
      shouldDirty: true,
      shouldTouch: true
    });

    // Analytics hook
    console.log('bullet_rewrite_accepted', { suggestedText });
    toast.success('Bullet updated successfully.');
  };

  const handleUndoRewrite = () => {
    if (bulletUndoStack.length === 0) {
      toast.error('No changes left to undo.');
      return;
    }

    const exp = workExperience[selectedRewriteExpIdx];
    if (!exp) return;
    const bullets = extractBullets(exp.description || '');
    if (bullets.length === 0) return;

    // Pop original from stack
    const prevBullet = bulletUndoStack[bulletUndoStack.length - 1];
    setBulletUndoStack(prev => prev.slice(0, -1));

    bullets[selectedRewriteBulletIdx] = prevBullet;
    const formattedHtml = `<ul>${bullets.map(b => `<li>${b}</li>`).join('')}</ul>`;
    setValue(`workExperience.${selectedRewriteExpIdx}.description`, formattedHtml, {
      shouldDirty: true,
      shouldTouch: true
    });

    // Analytics hook
    console.log('bullet_rewrite_undo');
    toast.success('Changes reverted successfully.');
  };

  // Clamp score helper
  const clampScore = (score: number) => Math.min(100, Math.max(0, score));

  const handleApplyBestSuggestion = () => {
    if (!rewriteSuggestions) return;
    
    // Priority order for score tie resolution: atsOptimized, actionOriented, quantified, concise
    const priorityKeys = ['atsOptimized', 'actionOriented', 'quantified', 'concise'] as const;
    
    let bestKey: typeof priorityKeys[number] = priorityKeys[0];
    let bestScore = clampScore(rewriteSuggestions[bestKey].score);

    for (let i = 1; i < priorityKeys.length; i++) {
      const key = priorityKeys[i];
      const score = clampScore(rewriteSuggestions[key].score);
      if (score > bestScore) {
        bestScore = score;
        bestKey = key;
      }
    }

    const bestText = editedSuggestions[bestKey] || rewriteSuggestions[bestKey].text;
    handleAcceptRewriteBullet(bestText);

    // Analytics hook
    console.log('bullet_rewrite_apply_best', { type: bestKey });
  };

  const handleNavigateHistory = (direction: 'back' | 'forward') => {
    if (direction === 'back') {
      if (rewriteHistoryIdx <= 0) return;
      const newIdx = rewriteHistoryIdx - 1;
      const data = rewriteHistory[newIdx];
      setRewriteSuggestions(data);
      setEditedSuggestions({
        actionOriented: data.actionOriented.text,
        quantified: data.quantified.text,
        concise: data.concise.text,
        atsOptimized: data.atsOptimized.text,
      });
      setRewriteHistoryIdx(newIdx);
      toast.success(`Loaded generation #${newIdx + 1}`);
      
      // Analytics hook
      console.log('bullet_rewrite_history_previous');
    } else {
      if (rewriteHistoryIdx >= rewriteHistory.length - 1) return;
      const newIdx = rewriteHistoryIdx + 1;
      const data = rewriteHistory[newIdx];
      setRewriteSuggestions(data);
      setEditedSuggestions({
        actionOriented: data.actionOriented.text,
        quantified: data.quantified.text,
        concise: data.concise.text,
        atsOptimized: data.atsOptimized.text,
      });
      setRewriteHistoryIdx(newIdx);
      toast.success(`Loaded generation #${newIdx + 1}`);
      
      // Analytics hook
      console.log('bullet_rewrite_history_next');
    }
  };

  const starterPrompts = [
    { label: '🔍 Critique My Resume', text: 'Critique my resume structure and metrics, and suggest improvements.' },
    { label: '👔 Get Career Advice', text: 'Analyze my experience and skills to suggest high-impact career advice.' },
    { label: '🤝 Interview Prep Questions', text: 'Generate 5 mock interview questions tailored to my resume.' },
    { label: '💡 Project Suggestions', text: 'Suggest 3 side projects I can build to strengthen my engineering stack.' },
    { label: '✏️ Optimize Summary', text: 'Rewrite my Professional Summary to highlight my technical experience.' },
    { label: '📈 Analyze ATS Score', text: 'Help me review potential keyword omissions and ATS formatting blocks.' }
  ];

  const getSmartRecommendations = () => {
    const recs = [];
    const fullName = watch('personalInfo.fullName');
    const summary = watch('personalInfo.summary');
    const experience = watch('workExperience') || [];
    const skills = watch('skills') || { technicalSkills: [], softSkills: [] };
    const linkedin = watch('personalInfo.linkedin');
    
    if (!fullName || fullName === 'John Doe') {
      recs.push({
        title: 'Update Full Name',
        prompt: 'Help me draft a resume heading with my contact info.',
        desc: 'Set your name and professional identity.'
      });
    }
    if (!summary) {
      recs.push({
        title: 'Draft Professional Summary',
        prompt: 'Rewrite my Professional Summary to be professional and impact-driven.',
        desc: 'Add a summary statement at the top of your resume.'
      });
    }
    if (experience.length === 0) {
      recs.push({
        title: 'Add Work Experience',
        prompt: 'What are standard work experience points I can add for a software engineer?',
        desc: 'No employment items have been listed yet.'
      });
    } else {
      const hasMetrics = experience.some(exp => /\d+%|\d+\s*years|\$\d+/i.test(exp.description || ''));
      if (!hasMetrics) {
        recs.push({
          title: 'Quantify Achievements',
          prompt: 'Critique my experience bullet points and suggest specific metrics to add.',
          desc: 'Add metrics (e.g. 30% speedup) to experience points.'
        });
      }
    }
    if ((skills.technicalSkills?.length || 0) === 0) {
      recs.push({
        title: 'Populate Skills List',
        prompt: 'Suggest technical skills for my resume based on my profile.',
        desc: 'Ensure skills section contains keywords for ATS parsing.'
      });
    }
    if (!linkedin) {
      recs.push({
        title: 'Add LinkedIn Profile',
        prompt: 'Why should I include LinkedIn on my resume and how do I format it?',
        desc: 'Link contact details to increase callback visibility.'
      });
    }
    
    return recs;
  };

  const recommendations = getSmartRecommendations();

  const getFieldLabel = (path: string): string => {
    if (path === 'personalInfo.summary') return 'Professional Summary';
    if (path === 'personalInfo.title') return 'Professional Title';
    if (path === 'personalInfo.fullName') return 'Full Name';
    if (path === 'personalInfo.email') return 'Email Address';
    
    const experienceMatch = path.match(/^workExperience\.(\d+)\.description$/);
    if (experienceMatch) {
      return `Experience #${parseInt(experienceMatch[1]) + 1} Bullets`;
    }
    
    const projectMatch = path.match(/^projects\.(\d+)\.description$/);
    if (projectMatch) {
      return `Project #${parseInt(projectMatch[1]) + 1} Desc`;
    }
    
    return path;
  };

  // Common watch values
  const resumeTitle = watch('personalInfo.title');

  // ==========================================================================
  // 1. STATE VARIABLES FOR FEATURES
  // ==========================================================================

  // Summary Generator
  const [isSummaryLoading, setIsSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  // Skills Suggestions
  const [isSkillsLoading, setIsSkillsLoading] = useState(false);
  const [skillsError, setSkillsError] = useState<string | null>(null);
  const [skillsSuggestions, setSkillsSuggestions] = useState<{ technical: string[]; soft: string[] } | null>(null);

  // STAR Bullet Optimizer
  const [bulletText, setBulletText] = useState('');
  const [optimizedBullets, setOptimizedBullets] = useState<string[]>([]);
  const [isBulletLoading, setIsBulletLoading] = useState(false);
  const [bulletError, setBulletError] = useState<string | null>(null);

  // ATS Matching & Tailoring
  const [jobDescription, setJobDescription] = useState('');
  const [atsResult, setAtsResult] = useState<any | null>(null);
  const [isAtsLoading, setIsAtsLoading] = useState(false);
  const [atsError, setAtsError] = useState<string | null>(null);

  const [tailorResult, setTailorResult] = useState<{
    suggestedTitle: string;
    suggestedSummary: string;
    tailoredBullets: Array<{ section: string; index: number; original: string; suggested: string }>;
  } | null>(null);

  // Metrics Quantification
  const [isQuantifyLoading, setIsQuantifyLoading] = useState(false);
  const [quantifyError, setQuantifyError] = useState<string | null>(null);
  const [quantifySuggestions, setQuantifySuggestions] = useState<Array<{
    original: string;
    suggestion: string;
    metrics: string[];
    expIndex: number;
    bulletIndex: number;
    companyName: string;
    positionTitle: string;
  }> | null>(null);

  // Cover Letter Generator
  const [coverLetterJobDescription, setCoverLetterJobDescription] = useState('');
  const [generatedCoverLetter, setGeneratedCoverLetter] = useState<string>('');
  const [isCoverLetterLoading, setIsCoverLetterLoading] = useState(false);
  const [coverLetterError, setCoverLetterError] = useState<string | null>(null);
  const [coverLetterStyle, setCoverLetterStyle] = useState<'professional' | 'storytelling' | 'executive' | 'internship' | 'creative' | 'concise'>('professional');
  const [coverLetterTone, setCoverLetterTone] = useState<'formal' | 'confident' | 'enthusiastic' | 'humble' | 'technical'>('confident');
  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [hiringManagerName, setHiringManagerName] = useState('');
  const [hiringManagerTitle, setHiringManagerTitle] = useState('');
  const [companyPersonalization, setCompanyPersonalization] = useState('');
  const [wordCount, setWordCount] = useState<number>(280);
  const [rewriteInstruction, setRewriteInstruction] = useState('');

  // Interview Prep
  const [interviewJobDescription, setInterviewJobDescription] = useState('');
  const [interviewQuestions, setInterviewQuestions] = useState<Array<{
    question: string;
    answer: string;
    type: 'behavioral' | 'technical' | 'situational';
  }> | null>(null);
  const [isInterviewLoading, setIsInterviewLoading] = useState(false);
  const [interviewError, setInterviewError] = useState<string | null>(null);
  const [expandedQuestionIdx, setExpandedQuestionIdx] = useState<number | null>(null);

  // Compare section state
  const [compareSection, setCompareSection] = useState<'summary' | 'experience' | 'skills'>('summary');



  const hasImportMetadata = !!watch('importMetadata' as any);
  const importMetadata = watch('importMetadata' as any);

  // AI Quality Audit
  const [auditResult, setAuditResult] = useState<{
    grammarIssues: string[];
    weakBullets: string[];
    missingAchievements: string[];
    missingSkills: string[];
    atsIssues: string[];
  } | null>(null);
  const [isAuditLoading, setIsAuditLoading] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);

  // Direct AI Rewrite / Repair Tool
  const [repairSection, setRepairSection] = useState<'summary' | 'experience' | 'project'>('summary');
  const [selectedExpIdx, setSelectedExpIdx] = useState<number>(0);
  const [selectedBulletIdx, setSelectedBulletIdx] = useState<number>(0);
  const [selectedProjIdx, setSelectedProjIdx] = useState<number>(0);
  const [repairTone, setRepairTone] = useState<'improve' | 'rewrite' | 'expand' | 'shorten' | 'professional' | 'executive' | 'technical'>('improve');
  const [repairOriginal, setRepairOriginal] = useState('');
  const [repairSuggestion, setRepairSuggestion] = useState('');
  const [isRepairLoading, setIsRepairLoading] = useState(false);
  const [repairError, setRepairError] = useState<string | null>(null);

  // ==========================================================================
  // ATS SKILL GAP ANALYZER STATE
  // ==========================================================================
  interface SkillGapPlacement {
    section: 'skills' | 'experience' | 'summary' | 'projects' | 'certifications';
    reason: string;
    example?: string;
  }
  interface SkillGapRecommendation {
    skill: string;
    priority: 'critical' | 'important' | 'nice-to-have';
    category: 'technical' | 'soft' | 'domain' | 'tool';
    placement: SkillGapPlacement[];
    confidence: number;
  }
  interface KeywordInsight {
    keyword: string;
    status: 'present' | 'missing' | 'overused';
    frequency?: number;
    suggestion?: string;
  }
  interface SkillGapWeakArea {
    area: string;
    reason: string;
    actionItem: string;
  }
  interface SkillGapResult {
    keywordMatchPercentage: number;
    confidenceScore: number;
    summary: string;
    criticalMissing: SkillGapRecommendation[];
    importantMissing: SkillGapRecommendation[];
    niceToHave: SkillGapRecommendation[];
    strongKeywords: KeywordInsight[];
    missingKeywords: KeywordInsight[];
    overusedKeywords: KeywordInsight[];
    weakAreas: SkillGapWeakArea[];
    actionItems: string[];
  }

  const [skillGapJD, setSkillGapJD] = useState('');
  const [atsSkillGapResult, setAtsSkillGapResult] = useState<SkillGapResult | null>(null);
  const [isSkillGapLoading, setIsSkillGapLoading] = useState(false);
  const [skillGapError, setSkillGapError] = useState<string | null>(null);
  const [expandedSkillKey, setExpandedSkillKey] = useState<string | null>(null);
  const skillGapAbortRef = useRef<AbortController | null>(null);
  const skillGapCache = useRef<Map<string, { result: SkillGapResult; createdAt: number }>>(new Map());

  const workExperience = watch('workExperience') || [];
  const projects = watch('projects') || [];
  const summaryText = watch('personalInfo.summary') || '';
  const education = watch('education') || [];
  const skills = watch('skills') || { technicalSkills: [], softSkills: [] };

  // Jarvis Context-Aware States
  const [jarvisLoading, setJarvisLoading] = useState(false);
  const [jarvisResult, setJarvisResult] = useState<any>(null);
  const [jarvisActionType, setJarvisActionType] = useState<string | null>(null);
  const [jarvisSelectedExpIdx, setJarvisSelectedExpIdx] = useState<number>(0);
  const [jarvisSelectedProjIdx, setJarvisSelectedProjIdx] = useState<number>(0);
  const [jarvisSelectedEduIdx, setJarvisSelectedEduIdx] = useState<number>(0);

  // Jarvis Context-Aware Executor
  const executeJarvisAction = async (action: string) => {
    setJarvisLoading(true);
    setJarvisResult(null);
    setJarvisActionType(action);
    
    const title = watch('personalInfo.title') || 'Software Engineer';
    const resumeData = getValues();
    
    try {
      if (action === 'experience-rewrite') {
        const exp = workExperience[jarvisSelectedExpIdx];
        if (!exp) return;
        const res = await fetch('/api/ai?action=rewrite-in-place', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: exp.description || '', tone: 'improve' }),
        });
        const data = await res.json();
        setJarvisResult(data.text);
      } else if (action === 'experience-impact') {
        const exp = workExperience[jarvisSelectedExpIdx];
        if (!exp) return;
        const res = await fetch('/api/ai?action=rewrite-in-place', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: exp.description || '', tone: 'executive' }),
        });
        const data = await res.json();
        setJarvisResult(data.text);
      } else if (action === 'experience-metrics') {
        const exp = workExperience[jarvisSelectedExpIdx];
        if (!exp) return;
        const prompt = `Rewrite this work experience description HTML (keep <ul> and <li> tags) to insert realistic, quantified metrics and percentages (e.g. "improved speed by 35%" or "reduced costs by 12%"): ${exp.description || ''}`;
        const res = await fetch('/api/ai?action=chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: prompt, history: [], resumeData }),
        });
        const data = await res.json();
        setJarvisResult(data.response);
      } else if (action === 'skills-missing') {
        const res = await fetch('/api/ai?action=skills', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, experience: workExperience }),
        });
        const data = await res.json();
        setJarvisResult({
          skills: Array.from(new Set([...(data.technical || []), ...(data.soft || [])])).slice(0, 8)
        });
      } else if (action === 'skills-tech') {
        const res = await fetch('/api/ai?action=skills', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, experience: workExperience }),
        });
        const data = await res.json();
        setJarvisResult({
          skills: (data.technical || []).slice(0, 8)
        });
      } else if (action === 'summary-generate') {
        const res = await fetch('/api/ai?action=summary', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, experience: workExperience, skills: skills.technicalSkills || [] }),
        });
        const data = await res.json();
        setJarvisResult(data.summary);
      } else if (action === 'summary-tone') {
        const currentSummary = watch('personalInfo.summary') || '';
        const res = await fetch('/api/ai?action=rewrite-in-place', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: currentSummary, tone: 'professional' }),
        });
        const data = await res.json();
        setJarvisResult(data.text);
      } else if (action === 'projects-optimize') {
        const proj = projects[jarvisSelectedProjIdx];
        if (!proj) return;
        const res = await fetch('/api/ai?action=rewrite-in-place', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: proj.description || '', tone: 'improve' }),
        });
        const data = await res.json();
        setJarvisResult(data.text);
      } else if (action === 'projects-rewrite') {
        const proj = projects[jarvisSelectedProjIdx];
        if (!proj) return;
        const res = await fetch('/api/ai?action=rewrite-in-place', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: proj.description || '', tone: 'technical' }),
        });
        const data = await res.json();
        setJarvisResult(data.text);
      } else if (action === 'education-format') {
        const edu = education[jarvisSelectedEduIdx];
        if (!edu) return;
        const prompt = `Rewrite this education description/notes to format it cleanly for a professional resume. Focus on clean layout, highlighting key coursework, honors, or GPA: ${edu.description || ''}`;
        const res = await fetch('/api/ai?action=chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: prompt, history: [], resumeData }),
        });
        const data = await res.json();
        setJarvisResult(data.response);
      }
    } catch (error) {
      console.error(error);
      toast.error("Failed to run Jarvis action");
    } finally {
      setJarvisLoading(false);
    }
  };

  // Synchronize repairOriginal content
  useEffect(() => {
    if (repairSection === 'summary') {
      setRepairOriginal(summaryText);
    } else if (repairSection === 'experience') {
      const exp = workExperience[selectedExpIdx];
      if (exp) {
        const bullets = extractBullets(exp.description || '');
        setRepairOriginal(bullets[selectedBulletIdx] || '');
      } else {
        setRepairOriginal('');
      }
    } else if (repairSection === 'project') {
      const proj = projects[selectedProjIdx];
      setRepairOriginal(proj?.description || '');
    }
  }, [repairSection, selectedExpIdx, selectedBulletIdx, selectedProjIdx, workExperience, projects, summaryText]);




  // ==========================================================================
  // 2. CORE ACTION HANDLERS (API INTEGRATION)
  // ==========================================================================

  // A. Generate Summary
  const handleGenerateSummary = async () => {
    setIsSummaryLoading(true);
    setSummaryError(null);
    const loaderToastId = toast.loading('AI is crafting your summary...');

    try {
      const values = getValues();
      const experienceList = (values.workExperience || []).map(exp => ({
        company: exp.company,
        position: exp.position,
        description: exp.description
      }));
      const skillsList = [
        ...(values.skills?.technicalSkills || []),
        ...(values.skills?.softSkills || [])
      ];

      const response = await fetch('/api/ai?action=summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: values.personalInfo?.title || '',
          skills: skillsList,
          experience: experienceList
        })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      setValue('personalInfo.summary', data.summary);
      toast.dismiss(loaderToastId);
      toast.success('Summary generated and autofilled!');
    } catch (err: any) {
      console.error(err);
      setSummaryError(err.message || 'Failed to generate summary.');
      toast.dismiss(loaderToastId);
      toast.error('AI Summary Generation failed.');
    } finally {
      setIsSummaryLoading(false);
    }
  };

  // B. Suggest Skills
  const handleSuggestSkills = async () => {
    setIsSkillsLoading(true);
    setSkillsError(null);
    const loaderToastId = toast.loading('Finding relevant skills suggestions...');

    try {
      const values = getValues();
      const experienceList = (values.workExperience || []).map(exp => ({
        company: exp.company,
        position: exp.position
      }));

      const response = await fetch('/api/ai?action=skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: values.personalInfo?.title || '',
          experience: experienceList
        })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      setSkillsSuggestions(data);
      toast.dismiss(loaderToastId);
      toast.success('Suggested skills generated successfully!');
    } catch (err: any) {
      console.error(err);
      setSkillsError(err.message || 'Failed to suggest skills.');
      toast.dismiss(loaderToastId);
      toast.error('Skills suggestion failed.');
    } finally {
      setIsSkillsLoading(false);
    }
  };

  const addSkillToResume = (category: 'technical' | 'soft', skillName: string) => {
    const fieldName = category === 'technical' ? 'skills.technicalSkills' : 'skills.softSkills';
    const currentSkills = getValues(fieldName) || [];
    if (currentSkills.includes(skillName)) {
      toast.info(`'${skillName}' is already added.`);
      return;
    }
    setValue(fieldName, [...currentSkills, skillName]);
    toast.success(`Added '${skillName}' to your skills!`);
  };

  // C. Optimize Bullet
  const handleOptimizeBullet = async () => {
    if (!bulletText.trim()) return;
    setIsBulletLoading(true);
    setBulletError(null);
    setOptimizedBullets([]);
    const loaderToastId = toast.loading('Optimizing bullet point structure...');

    try {
      const values = getValues();
      const recentJob = values.workExperience?.[0];

      const response = await fetch('/api/ai?action=optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: bulletText,
          position: recentJob?.position || 'Software Engineer',
          company: recentJob?.company || 'Company'
        })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      setOptimizedBullets(data.options || []);
      toast.dismiss(loaderToastId);
      toast.success('Generated 3 STAR bullet suggestions!');
    } catch (err: any) {
      console.error(err);
      setBulletError(err.message || 'Failed to optimize bullet point.');
      toast.dismiss(loaderToastId);
      toast.error('Optimization failed.');
    } finally {
      setIsBulletLoading(false);
    }
  };

  // D. ATS Analysis & Tailoring
  const handleAtsAndTailor = async () => {
    if (!jobDescription.trim()) return;
    setIsAtsLoading(true);
    setAtsError(null);
    setAtsResult(null);
    setTailorResult(null);

    const loaderToastId = toast.loading('Running ATS audit and tailoring recommendations...');

    try {
      const resumeData = getValues();

      // Parallel requests for faster responses
      const [atsResponse, tailorResponse] = await Promise.all([
        fetch('/api/ai?action=ats', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resumeData, jobDescription })
        }),
        fetch('/api/ai?action=tailor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resumeData, jobDescription })
        })
      ]);

      const atsData = await atsResponse.json();
      const tailorData = await tailorResponse.json();

      if (atsData.error) throw new Error(atsData.error);
      if (tailorData.error) throw new Error(tailorData.error);

      setAtsResult(atsData);
      setTailorResult(tailorData);
      toast.dismiss(loaderToastId);
      toast.success(`Analysis finished! Match Score: ${atsData.score}%`);
    } catch (err: any) {
      console.error(err);
      setAtsError(err.message || 'Failed to analyze matching score.');
      toast.dismiss(loaderToastId);
      toast.error('ATS Analysis & Tailoring failed.');
    } finally {
      setIsAtsLoading(false);
    }
  };

  const applyTailoredField = (fieldName: 'personalInfo.title' | 'personalInfo.summary', value: string) => {
    setValue(fieldName, value);
    toast.success(`Applied tailored ${fieldName.split('.')[1]}!`);
  };

  const applyTailoredBullet = (index: number, suggestedText: string) => {
    // RichTextEditor expects html like <ul><li>...</li></ul>, let's format it
    const formattedHtml = `<ul><li>${suggestedText}</li></ul>`;
    setValue(`workExperience.${index}.description`, formattedHtml);
    toast.success(`Applied optimized experience bullet at item #${index + 1}!`);
  };

  const applySuggestion = (fieldPath: string, suggestionText: string) => {
    if (!fieldPath) return;

    if (fieldPath.startsWith('skills.')) {
      const matches = suggestionText.match(/'([^']+)'/);
      const keyword = matches ? matches[1] : suggestionText;
      const fieldName = fieldPath as 'skills.technicalSkills' | 'skills.softSkills';
      const current = getValues(fieldName) || [];
      if (!current.includes(keyword)) {
        setValue(fieldName, [...current, keyword], { shouldDirty: true, shouldTouch: true });
        toast.success(`Added '${keyword}' to your skills!`);
      } else {
        toast.info(`'${keyword}' is already in your skills.`);
      }
    } else {
      setValue(fieldPath as any, suggestionText, { shouldDirty: true, shouldTouch: true });
      toast.success(`Updated ${getFieldLabel(fieldPath)}!`);
    }
  };

  // E. Cover Letter Generator
  const handleGenerateCoverLetter = async () => {
    setIsCoverLetterLoading(true);
    setCoverLetterError(null);
    setGeneratedCoverLetter('');
    const loaderToastId = toast.loading('Drafting tailored cover letter...');

    try {
      const resumeData = getValues();

      const response = await fetch('/api/ai?action=cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeData,
          jobDescription: coverLetterJobDescription,
          style: coverLetterStyle,
          tone: coverLetterTone,
          companyName: companyName || 'Company',
          jobTitle: jobTitle || 'Role',
          hiringManagerName,
          hiringManagerTitle,
          companyPersonalization,
          wordCount
        })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      setGeneratedCoverLetter(data.coverLetter);
      toast.dismiss(loaderToastId);
      toast.success('Cover letter generated!');
    } catch (err: any) {
      console.error(err);
      setCoverLetterError(err.message || 'Failed to generate cover letter.');
      toast.dismiss(loaderToastId);
      toast.error('Cover letter drafting failed.');
    } finally {
      setIsCoverLetterLoading(false);
    }
  };

  const handleImproveCoverLetter = async () => {
    if (!generatedCoverLetter) return;
    setIsCoverLetterLoading(true);
    setCoverLetterError(null);
    const loaderToastId = toast.loading('AI is improving your cover letter...');

    try {
      const response = await fetch('/api/ai?action=cover-letter-improve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ letter: generatedCoverLetter })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      setGeneratedCoverLetter(data.coverLetter);
      toast.dismiss(loaderToastId);
      toast.success('Cover letter improved!');
    } catch (err: any) {
      console.error(err);
      setCoverLetterError(err.message || 'Failed to improve cover letter.');
      toast.dismiss(loaderToastId);
      toast.error('AI Improvement failed.');
    } finally {
      setIsCoverLetterLoading(false);
    }
  };

  const handleRewriteCoverLetter = async () => {
    if (!generatedCoverLetter || !rewriteInstruction.trim()) return;
    setIsCoverLetterLoading(true);
    setCoverLetterError(null);
    const loaderToastId = toast.loading('AI is rewriting cover letter...');

    try {
      const response = await fetch('/api/ai?action=cover-letter-rewrite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          letter: generatedCoverLetter,
          instruction: rewriteInstruction
        })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      setGeneratedCoverLetter(data.coverLetter);
      setRewriteInstruction('');
      toast.dismiss(loaderToastId);
      toast.success('Cover letter rewritten successfully!');
    } catch (err: any) {
      console.error(err);
      setCoverLetterError(err.message || 'Failed to rewrite cover letter.');
      toast.dismiss(loaderToastId);
      toast.error('AI Rewrite failed.');
    } finally {
      setIsCoverLetterLoading(false);
    }
  };

  const handleSaveCoverLetter = async () => {
    if (!generatedCoverLetter) return;
    const loaderToastId = toast.loading('Saving cover letter to dashboard...');

    try {
      const res = await createCoverLetter({
        resumeId,
        title: `${companyName || 'Company'} Cover Letter - ${coverLetterStyle.toUpperCase()}`,
        recipientName: hiringManagerName,
        recipientTitle: hiringManagerTitle,
        companyName: companyName || 'Company',
        jobTitle: jobTitle || 'Role',
        letterBody: generatedCoverLetter,
        style: coverLetterStyle,
        tone: coverLetterTone
      });

      if (!res.success) throw new Error(res.error);
      toast.dismiss(loaderToastId);
      toast.success('Cover letter saved to dashboard!');
    } catch (err: any) {
      console.error(err);
      toast.dismiss(loaderToastId);
      toast.error(err.message || 'Failed to save cover letter.');
    }
  };

  const handleExportPDF = () => {
    if (!generatedCoverLetter) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('Popup blocked. Please allow popups to export PDF.');
      return;
    }

    const name = watch('personalInfo.fullName') || '';
    const email = watch('personalInfo.email') || '';
    const phone = watch('personalInfo.phone') || '';
    const address = watch('personalInfo.location') || '';

    const dateStr = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    const htmlContent = `
      <html>
        <head>
          <title>${companyName || 'Company'} Cover Letter - ${name}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
            @page {
              size: A4;
              margin: 20mm;
            }
            body {
              font-family: 'Inter', sans-serif;
              color: #1e293b;
              line-height: 1.6;
              font-size: 11pt;
              margin: 0;
              padding: 0;
            }
            .header {
              margin-bottom: 25px;
              border-bottom: 2px solid #e2e8f0;
              padding-bottom: 15px;
            }
            .sender-name {
              font-size: 20pt;
              font-weight: 700;
              color: #0f172a;
              margin: 0 0 5px 0;
              letter-spacing: -0.5px;
            }
            .sender-info {
              font-size: 9.5pt;
              color: #475569;
              margin: 0;
            }
            .date {
              margin-bottom: 25px;
              color: #64748b;
              font-weight: 500;
            }
            .recipient {
              margin-bottom: 25px;
            }
            .recipient-title {
              font-weight: 600;
              color: #0f172a;
            }
            .company {
              font-weight: 500;
              color: #334155;
            }
            .body {
              white-space: pre-wrap;
              color: #1e293b;
              text-align: justify;
            }
            .signature {
              margin-top: 40px;
            }
            @media print {
              body {
                -webkit-print-color-adjust: exact;
              }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1 class="sender-name">${name}</h1>
            <p class="sender-info">
              ${email ? `Email: ${email}` : ''} 
              ${phone ? ` | Phone: ${phone}` : ''}
              ${address ? ` | Address: ${address}` : ''}
            </p>
          </div>
          <div class="date">${dateStr}</div>
          <div class="recipient">
            ${hiringManagerName ? `<div class="recipient-title">${hiringManagerName}${hiringManagerTitle ? `, ${hiringManagerTitle}` : ''}</div>` : ''}
            <div class="company">${companyName || 'Company'}</div>
          </div>
          <div class="body">${generatedCoverLetter}</div>
          <div class="signature">
            <p>Sincerely,</p>
            <br/>
            <p style="font-weight: 600; color: #0f172a;">${name}</p>
          </div>
          <script>
            window.onload = function() {
              window.print();
              window.onafterprint = function() {
                window.close();
              };
            }
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  // Helper extractBullets moved to top level

  const handleQuantify = async () => {
    setIsQuantifyLoading(true);
    setQuantifyError(null);
    setQuantifySuggestions(null);
    const loaderToastId = toast.loading('Analyzing achievements for quantification suggestions...');

    try {
      const values = getValues();
      const experiences = values.workExperience || [];
      const flatBullets: string[] = [];
      const mapping: Array<{ expIndex: number; bulletIndex: number }> = [];

      experiences.forEach((exp, expIdx) => {
        const bullets = extractBullets(exp.description || '');
        bullets.forEach((bullet, bulletIdx) => {
          flatBullets.push(bullet);
          mapping.push({ expIndex: expIdx, bulletIndex: bulletIdx });
        });
      });

      if (flatBullets.length === 0) {
        setQuantifySuggestions([]);
        toast.dismiss(loaderToastId);
        toast.info('No experience bullet points found to analyze.');
        return;
      }

      const response = await fetch('/api/ai?action=quantify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bullets: flatBullets })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      const suggestionsWithMeta = (data.suggestions || []).map((s: any, idx: number) => {
        const mapItem = mapping[idx];
        return {
          ...s,
          expIndex: mapItem?.expIndex ?? -1,
          bulletIndex: mapItem?.bulletIndex ?? -1,
          companyName: mapItem ? (experiences[mapItem.expIndex]?.company || 'Experience') : 'Experience',
          positionTitle: mapItem ? (experiences[mapItem.expIndex]?.position || 'Role') : 'Role'
        };
      }).filter((s: any) => s.expIndex !== -1);

      setQuantifySuggestions(suggestionsWithMeta);
      toast.dismiss(loaderToastId);
      toast.success('Generated metric suggestions successfully!');
    } catch (err: any) {
      console.error(err);
      setQuantifyError(err.message || 'Failed to suggest metrics.');
      toast.dismiss(loaderToastId);
      toast.error('Metrics analysis failed.');
    } finally {
      setIsQuantifyLoading(false);
    }
  };

  const applyQuantifiedBullet = (expIndex: number, bulletIndex: number, suggestedText: string) => {
    const values = getValues();
    const exp = values.workExperience?.[expIndex];
    if (!exp) return;

    const rawDescription = exp.description || '';
    const bullets = extractBullets(rawDescription);

    if (bullets.length === 0) {
      const formattedHtml = `<ul><li>${suggestedText}</li></ul>`;
      setValue(`workExperience.${expIndex}.description`, formattedHtml, { shouldDirty: true, shouldTouch: true });
    } else {
      bullets[bulletIndex] = suggestedText;
      const formattedHtml = `<ul>${bullets.map(b => `<li>${b}</li>`).join('')}</ul>`;
      setValue(`workExperience.${expIndex}.description`, formattedHtml, { shouldDirty: true, shouldTouch: true });
    }

    toast.success(`Applied metric suggestion to item #${expIndex + 1}!`);
  };


  // G. Interview Prep
  const handleGenerateInterviewPrep = async () => {
    if (!interviewJobDescription.trim()) return;
    setIsInterviewLoading(true);
    setInterviewError(null);
    setInterviewQuestions(null);
    setExpandedQuestionIdx(null);
    const loaderToastId = toast.loading('Preparing practice interview questions...');

    try {
      const resumeData = getValues();

      const response = await fetch('/api/ai?action=interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          resumeData,
          jobDescription: interviewJobDescription
        })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      setInterviewQuestions(data.questions || []);
      toast.dismiss(loaderToastId);
      toast.success('Generated 5 mock interview questions!');
    } catch (err: any) {
      console.error(err);
      setInterviewError(err.message || 'Failed to generate interview questions.');
      toast.dismiss(loaderToastId);
      toast.error('Interview Prep generation failed.');
    } finally {
      setIsInterviewLoading(false);
    }
  };

  // Run AI Resume Audit Check
  const handleRunAudit = async () => {
    setIsAuditLoading(true);
    setAuditError(null);
    setAuditResult(null);
    const loaderToastId = toast.loading('Running AI quality audit on your resume...');

    try {
      const resumeData = getValues();
      const response = await fetch('/api/ai?action=audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeData })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      setAuditResult(data);
      toast.dismiss(loaderToastId);
      toast.success('Resume quality audit complete!');
    } catch (err: any) {
      console.error(err);
      setAuditError(err.message || 'Failed to perform quality audit.');
      toast.dismiss(loaderToastId);
      toast.error('Quality audit failed.');
    } finally {
      setIsAuditLoading(false);
    }
  };

  // Run AI Direct Repair
  const handleGenerateRepair = async () => {
    if (!repairOriginal.trim()) {
      toast.error('Select a section with content to repair.');
      return;
    }
    setIsRepairLoading(true);
    setRepairError(null);
    setRepairSuggestion('');
    const loaderToastId = toast.loading('Generating AI suggestion...');

    try {
      const response = await fetch('/api/ai?action=rewrite-in-place', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: repairOriginal,
          tone: repairTone
        })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error);

      setRepairSuggestion(data.text || '');
      toast.dismiss(loaderToastId);
      toast.success('AI suggestion generated! You can edit it below.');
    } catch (err: any) {
      console.error(err);
      setRepairError(err.message || 'Failed to generate repair suggestion.');
      toast.dismiss(loaderToastId);
      toast.error('AI suggestion generation failed.');
    } finally {
      setIsRepairLoading(false);
    }
  };

  // Apply repair suggestion to resume
  const handleAcceptRepair = () => {
    if (!repairSuggestion.trim()) return;

    if (repairSection === 'summary') {
      setValue('personalInfo.summary', repairSuggestion, { shouldDirty: true, shouldTouch: true });
      toast.success('Professional Summary updated!');
    } else if (repairSection === 'experience') {
      const exp = workExperience[selectedExpIdx];
      if (exp) {
        const bullets = extractBullets(exp.description || '');
        if (bullets.length === 0) {
          const formattedHtml = `<ul><li>${repairSuggestion}</li></ul>`;
          setValue(`workExperience.${selectedExpIdx}.description`, formattedHtml, { shouldDirty: true, shouldTouch: true });
        } else {
          bullets[selectedBulletIdx] = repairSuggestion;
          const formattedHtml = `<ul>${bullets.map(b => `<li>${b}</li>`).join('')}</ul>`;
          setValue(`workExperience.${selectedExpIdx}.description`, formattedHtml, { shouldDirty: true, shouldTouch: true });
        }
        toast.success(`Experience bullet point updated!`);
      }
    } else if (repairSection === 'project') {
      setValue(`projects.${selectedProjIdx}.description`, repairSuggestion, { shouldDirty: true, shouldTouch: true });
      toast.success(`Project description updated!`);
    }

    setRepairSuggestion('');
  };

  // Discard repair suggestion
  const handleRejectRepair = () => {
    setRepairSuggestion('');
    toast.info('Suggestion discarded.');
  };

  // ==========================================================================
  // SKILL GAP ANALYZER HELPERS & HANDLERS
  // ==========================================================================

  // Normalize and sort skill gap result: dedup across priority groups and sort by confidence desc then alphabetical
  const normalizeAndSortSkillGapResult = (result: SkillGapResult): SkillGapResult => {
    const seen = new Set<string>();
    const dedup = (skills: SkillGapRecommendation[]) =>
      skills
        .filter(s => {
          const key = s.skill.trim().toLowerCase();
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .sort((a, b) =>
          b.confidence !== a.confidence
            ? b.confidence - a.confidence
            : a.skill.localeCompare(b.skill)
        );

    return {
      ...result,
      criticalMissing: dedup(result.criticalMissing || []),
      importantMissing: dedup(result.importantMissing || []),
      niceToHave: dedup(result.niceToHave || []),
    };
  };

  // Add a single skill from gap analysis to resume skills
  const handleAddSkillFromGap = (skill: string, category: string) => {
    const target = category === 'soft' ? 'skills.softSkills' : 'skills.technicalSkills';
    const current: string[] = getValues(target as any) || [];
    const normalizedNew = skill.trim().toLowerCase();
    const alreadyExists = current.some(s => s.trim().toLowerCase() === normalizedNew);
    if (alreadyExists) {
      toast.info(`'${skill}' is already in your skills.`);
      return;
    }
    setValue(target as any, [...current, skill.trim()], { shouldDirty: true, shouldTouch: true });
    toast.success(`Added '${skill}' to your skills!`);
    console.log('skill_gap_skill_added', { skill, category });
  };

  // Add all critical skills at once
  const handleAddAllCriticalSkills = () => {
    if (!atsSkillGapResult) return;
    const currentTech: string[] = getValues('skills.technicalSkills') || [];
    const currentSoft: string[] = getValues('skills.softSkills') || [];
    const allCurrentLower = [...currentTech, ...currentSoft].map(s => s.trim().toLowerCase());
    let addedCount = 0;
    const newTech = [...currentTech];
    const newSoft = [...currentSoft];
    atsSkillGapResult.criticalMissing.forEach(rec => {
      const normalized = rec.skill.trim().toLowerCase();
      if (!allCurrentLower.includes(normalized)) {
        allCurrentLower.push(normalized);
        if (rec.category === 'soft') newSoft.push(rec.skill.trim());
        else newTech.push(rec.skill.trim());
        addedCount++;
      }
    });
    if (addedCount === 0) {
      toast.info('All critical skills are already in your resume.');
      return;
    }
    setValue('skills.technicalSkills', newTech, { shouldDirty: true, shouldTouch: true });
    setValue('skills.softSkills', newSoft, { shouldDirty: true, shouldTouch: true });
    toast.success(`Added ${addedCount} critical skill${addedCount > 1 ? 's' : ''} to your resume!`);
    console.log('skill_gap_add_all_critical', { count: addedCount });
  };

  // Add all important skills at once
  const handleAddAllImportantSkills = () => {
    if (!atsSkillGapResult) return;
    const currentTech: string[] = getValues('skills.technicalSkills') || [];
    const currentSoft: string[] = getValues('skills.softSkills') || [];
    const allCurrentLower = [...currentTech, ...currentSoft].map(s => s.trim().toLowerCase());
    let addedCount = 0;
    const newTech = [...currentTech];
    const newSoft = [...currentSoft];
    atsSkillGapResult.importantMissing.forEach(rec => {
      const normalized = rec.skill.trim().toLowerCase();
      if (!allCurrentLower.includes(normalized)) {
        allCurrentLower.push(normalized);
        if (rec.category === 'soft') newSoft.push(rec.skill.trim());
        else newTech.push(rec.skill.trim());
        addedCount++;
      }
    });
    if (addedCount === 0) {
      toast.info('All important skills are already in your resume.');
      return;
    }
    setValue('skills.technicalSkills', newTech, { shouldDirty: true, shouldTouch: true });
    setValue('skills.softSkills', newSoft, { shouldDirty: true, shouldTouch: true });
    toast.success(`Added ${addedCount} important skill${addedCount > 1 ? 's' : ''} to your resume!`);
    console.log('skill_gap_add_all_important', { count: addedCount });
  };

  // Copy all suggestions to clipboard
  const handleCopySkillGapSuggestions = () => {
    if (!atsSkillGapResult) return;
    const lines: string[] = [
      `ATS Skill Gap Analysis — Keyword Match: ${atsSkillGapResult.keywordMatchPercentage}%`,
      '',
      '--- CRITICAL MISSING SKILLS ---',
      ...atsSkillGapResult.criticalMissing.map(s => `• ${s.skill} (${s.category}) — ${s.placement[0]?.reason || ''}`),
      '',
      '--- IMPORTANT SKILLS ---',
      ...atsSkillGapResult.importantMissing.map(s => `• ${s.skill} (${s.category}) — ${s.placement[0]?.reason || ''}`),
      '',
      '--- NICE-TO-HAVE ---',
      ...atsSkillGapResult.niceToHave.map(s => `• ${s.skill}`),
      '',
      '--- WEAK AREAS ---',
      ...atsSkillGapResult.weakAreas.map(w => `• ${w.area}: ${w.actionItem}`),
      '',
      '--- ACTION ITEMS ---',
      ...atsSkillGapResult.actionItems.map((a, i) => `${i + 1}. ${a}`),
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    toast.success('All suggestions copied to clipboard!');
    console.log('skill_gap_copy_suggestions');
  };

  // Download skill gap report as .txt
  const handleDownloadSkillGapReport = () => {
    if (!atsSkillGapResult) return;
    const r = atsSkillGapResult;
    const lines = [
      '========================================',
      'ATS SKILL GAP ANALYSIS REPORT',
      '========================================',
      '',
      `Keyword Match: ${r.keywordMatchPercentage}%`,
      `Confidence Score: ${r.confidenceScore}`,
      '',
      'SUMMARY',
      '-------',
      r.summary,
      '',
      'CRITICAL MISSING SKILLS',
      '-----------------------',
      ...r.criticalMissing.map(s => [
        `Skill: ${s.skill}  |  Category: ${s.category}  |  Confidence: ${s.confidence}%`,
        ...s.placement.map(p => `  → ${p.section.toUpperCase()}: ${p.reason}${p.example ? `\n    Example: "${p.example}"` : ''}`),
        ''
      ]).flat(),
      'IMPORTANT SKILLS',
      '----------------',
      ...r.importantMissing.map(s => [
        `Skill: ${s.skill}  |  Category: ${s.category}  |  Confidence: ${s.confidence}%`,
        ...s.placement.map(p => `  → ${p.section.toUpperCase()}: ${p.reason}${p.example ? `\n    Example: "${p.example}"` : ''}`),
        ''
      ]).flat(),
      'NICE-TO-HAVE SKILLS',
      '-------------------',
      ...r.niceToHave.map(s => `${s.skill}  (${s.category})`),
      '',
      'WEAK AREAS',
      '----------',
      ...r.weakAreas.map(w => `Area: ${w.area}\nReason: ${w.reason}\nAction: ${w.actionItem}\n`),
      'ACTION ITEMS',
      '------------',
      ...r.actionItems.map((a, i) => `${i + 1}. ${a}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'skill-gap-report.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('Report downloaded as skill-gap-report.txt!');
    console.log('skill_gap_download_recommendations');
  };

  // Main skill gap analysis handler (AbortController + cache)
  const handleRunSkillGapAnalysis = async (bypassCache = false) => {
    const jd = skillGapJD.trim();
    if (!jd) {
      toast.error('Please paste a job description first.');
      return;
    }
    if (jd.length > 25000) {
      toast.error('Job description is too long. Please trim it to under 25,000 characters.');
      return;
    }

    // Abort any previous in-flight request
    if (skillGapAbortRef.current) {
      skillGapAbortRef.current.abort();
    }
    skillGapAbortRef.current = new AbortController();
    const { signal } = skillGapAbortRef.current;

    // Cache check (30-min TTL) — bypassed when reanalyzing
    const now = Date.now();
    const CACHE_TTL = 30 * 60 * 1000;
    if (!bypassCache) {
      const cached = skillGapCache.current.get(jd);
      if (cached && now - cached.createdAt < CACHE_TTL) {
        setAtsSkillGapResult(normalizeAndSortSkillGapResult(cached.result));
        setSkillGapError(null);
        setIsSkillGapLoading(false);
        toast.success('Loaded from cache. Click Reanalyze for a fresh result.');
        return;
      }
    }

    setIsSkillGapLoading(true);
    setSkillGapError(null);
    console.log('skill_gap_analysis_started', { jdLength: jd.length });
    const loaderToastId = toast.loading('Analyzing skill gaps against job description...');

    try {
      const resumeData = getValues();
      const res = await fetch('/api/ai?action=skill-gap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeData, jobDescription: jd }),
        signal,
      });
      if (!res.ok) throw new Error(`Server responded with status ${res.status}.`);
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      const normalized = normalizeAndSortSkillGapResult(data as SkillGapResult);

      // Store in cache and prune expired entries
      skillGapCache.current.set(jd, { result: normalized, createdAt: now });
      skillGapCache.current.forEach((v, k) => {
        if (now - v.createdAt >= CACHE_TTL) skillGapCache.current.delete(k);
      });

      setAtsSkillGapResult(normalized);
      toast.dismiss(loaderToastId);
      toast.success('Skill gap analysis complete!');
      console.log('skill_gap_analysis_completed', { match: normalized.keywordMatchPercentage });
      if (bypassCache) console.log('skill_gap_reanalyzed', { match: normalized.keywordMatchPercentage });
    } catch (err: any) {
      if (err.name === 'AbortError') {
        console.log('Skill gap request aborted (superseded by newer request).');
        return;
      }
      console.error('Skill gap analysis error:', err);
      const isOffline = !navigator.onLine;
      const errMsg = isOffline
        ? 'You appear to be offline. Please check your connection and try again.'
        : err.message?.includes('JSON') || err.message?.includes('parse')
        ? 'Failed to parse AI response. Please try reanalyzing.'
        : err.message || 'Analysis failed. Please try again.';
      setSkillGapError(errMsg);
      toast.dismiss(loaderToastId);
      toast.error(errMsg);
    } finally {
      if (skillGapAbortRef.current?.signal === signal) {
        setIsSkillGapLoading(false);
      }
    }
  };

  const tabsList = [
    { id: 'copilot', label: 'Co-Pilot', icon: <Sparkles className="w-3 h-3" /> },
    { id: 'rewriter', label: 'Bullet Rewriter', icon: <Sparkles className="w-3 h-3" /> },
    { id: 'ats', label: 'ATS Score', icon: <TrendingUp className="w-3 h-3" /> },
    { id: 'skill-gap', label: 'Skill Gap', icon: <Target className="w-3 h-3" /> },
    { id: 'tailor', label: 'Tailor', icon: <Target className="w-3 h-3" /> },
    { id: 'coverletter', label: 'Cover Letter', icon: <FileText className="w-3 h-3" /> },
    { id: 'interview', label: 'Interview Prep', icon: <HelpCircle className="w-3 h-3" /> },
    { id: 'chat', label: 'AI Coach', icon: <MessageSquare className="w-3 h-3" /> },
    { id: 'repair', label: 'Resume Repair', icon: <ShieldAlert className="w-3 h-3" /> },
    { id: 'gap-advisor', label: 'Gap Advisor', icon: <CalendarDays className="w-3 h-3" /> }
  ] as const;

  // ==========================================================================
  // 3. UI RENDER MARKUP
  // ==========================================================================
  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Title */}
      <div className="flex items-center gap-2 border-b border-slate-900 pb-3 shrink-0">
        <Brain className="w-5 h-5 text-indigo-400" />
        <h3 className="text-sm font-bold text-white tracking-tight">AI Co-Pilot Suite</h3>
      </div>

      {/* ====================================================================
         JARVIS CONTEXT-AWARE ASSISTANT WIDGET
         ==================================================================== */}
      {activeSection && (
        <div className="bg-slate-900/30 border border-slate-800 rounded-2xl p-4 space-y-3 shrink-0 animate-fade-in relative z-25">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-405">Jarvis Context Copilot</span>
            </div>
            <span className="text-[9px] font-extrabold uppercase bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded-full">
              {activeSection === 'personalInfo' ? 'Contact Info' 
                : activeSection === 'workExperience' ? 'Experience' 
                : activeSection === 'summary' ? 'Summary' 
                : activeSection === 'education' ? 'Education' 
                : activeSection === 'projects' ? 'Projects' 
                : activeSection === 'skills' ? 'Skills' 
                : activeSection === 'certificates' ? 'Certificates'
                : activeSection === 'achievements' ? 'Achievements'
                : activeSection.startsWith('custom_') ? 'Custom Section'
                : activeSection}
            </span>
          </div>

          {/* Section Selector Dropdowns if needed */}
          {activeSection === 'workExperience' && workExperience.length > 0 && (
            <div className="flex items-center justify-between gap-2 text-xxs">
              <span className="text-slate-400">Target Role:</span>
              <select
                aria-label="Select Work Experience for Jarvis"
                value={jarvisSelectedExpIdx}
                onChange={(e) => {
                  setJarvisSelectedExpIdx(parseInt(e.target.value));
                  setJarvisResult(null);
                }}
                className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-white text-[10px]"
              >
                {workExperience.map((item: any, idx: number) => (
                  <option key={idx} value={idx}>
                    {item.company ? `${item.position || 'Role'} at ${item.company}` : `Experience #${idx + 1}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeSection === 'projects' && projects.length > 0 && (
            <div className="flex items-center justify-between gap-2 text-xxs">
              <span className="text-slate-400">Target Project:</span>
              <select
                aria-label="Select Project for Jarvis"
                value={jarvisSelectedProjIdx}
                onChange={(e) => {
                  setJarvisSelectedProjIdx(parseInt(e.target.value));
                  setJarvisResult(null);
                }}
                className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-white text-[10px]"
              >
                {projects.map((item: any, idx: number) => (
                  <option key={idx} value={idx}>
                    {item.projectName || `Project #${idx + 1}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          {activeSection === 'education' && education.length > 0 && (
            <div className="flex items-center justify-between gap-2 text-xxs">
              <span className="text-slate-400">Target Institution:</span>
              <select
                aria-label="Select Education for Jarvis"
                value={jarvisSelectedEduIdx}
                onChange={(e) => {
                  setJarvisSelectedEduIdx(parseInt(e.target.value));
                  setJarvisResult(null);
                }}
                className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-white text-[10px]"
              >
                {education.map((item: any, idx: number) => (
                  <option key={idx} value={idx}>
                    {item.school ? `${item.degree || 'Degree'} at ${item.school}` : `Education #${idx + 1}`}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Context actions grid */}
          <div className="grid grid-cols-2 gap-2">
            {activeSection === 'workExperience' && (
              <>
                <button
                  type="button"
                  onClick={() => executeJarvisAction('experience-rewrite')}
                  disabled={jarvisLoading || workExperience.length === 0}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 text-[10px] font-bold text-white bg-indigo-600/90 hover:bg-indigo-600 rounded-xl disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Rewrite Experience
                </button>
                <button
                  type="button"
                  onClick={() => executeJarvisAction('experience-impact')}
                  disabled={jarvisLoading || workExperience.length === 0}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 text-[10px] font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700/60 rounded-xl disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Improve Impact
                </button>
                <button
                  type="button"
                  onClick={() => executeJarvisAction('experience-metrics')}
                  disabled={jarvisLoading || workExperience.length === 0}
                  className="col-span-2 flex items-center justify-center gap-1.5 py-2 px-3 text-[10px] font-bold text-amber-400 bg-amber-500/10 hover:bg-amber-600 hover:text-white border border-amber-500/20 rounded-xl disabled:opacity-40 transition-all cursor-pointer shadow-sm"
                >
                  <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                  Add Metrics
                </button>
              </>
            )}

            {activeSection === 'skills' && (
              <>
                <button
                  type="button"
                  onClick={() => executeJarvisAction('skills-missing')}
                  disabled={jarvisLoading}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 text-[10px] font-bold text-white bg-indigo-600/90 hover:bg-indigo-600 rounded-xl disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Add Missing Skills
                </button>
                <button
                  type="button"
                  onClick={() => executeJarvisAction('skills-tech')}
                  disabled={jarvisLoading}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 text-[10px] font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700/60 rounded-xl disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Suggest Technologies
                </button>
              </>
            )}

            {(activeSection === 'personalInfo' || activeSection === 'summary') && (
              <>
                <button
                  type="button"
                  onClick={() => executeJarvisAction('summary-generate')}
                  disabled={jarvisLoading}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 text-[10px] font-bold text-white bg-indigo-600/90 hover:bg-indigo-600 rounded-xl disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Generate Summary
                </button>
                <button
                  type="button"
                  onClick={() => executeJarvisAction('summary-tone')}
                  disabled={jarvisLoading}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 text-[10px] font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700/60 rounded-xl disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Improve Tone
                </button>
              </>
            )}

            {activeSection === 'projects' && (
              <>
                <button
                  type="button"
                  onClick={() => executeJarvisAction('projects-optimize')}
                  disabled={jarvisLoading || projects.length === 0}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 text-[10px] font-bold text-white bg-indigo-600/90 hover:bg-indigo-600 rounded-xl disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Optimize Projects
                </button>
                <button
                  type="button"
                  onClick={() => executeJarvisAction('projects-rewrite')}
                  disabled={jarvisLoading || projects.length === 0}
                  className="flex items-center justify-center gap-1.5 py-2 px-3 text-[10px] font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700/60 rounded-xl disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Rewrite Descriptions
                </button>
              </>
            )}

            {activeSection === 'education' && (
              <>
                <button
                  type="button"
                  onClick={() => executeJarvisAction('education-format')}
                  disabled={jarvisLoading || education.length === 0}
                  className="col-span-2 flex items-center justify-center gap-1.5 py-2 px-3 text-[10px] font-bold text-white bg-indigo-600/90 hover:bg-indigo-600 rounded-xl disabled:opacity-40 transition-colors cursor-pointer"
                >
                  Improve Education Formatting
                </button>
              </>
            )}

            {!['workExperience', 'skills', 'personalInfo', 'summary', 'projects', 'education'].includes(activeSection) && (
              <p className="col-span-2 text-xxs text-slate-500 italic text-center py-1">
                Edit Experience, Skills, Summary, Projects, or Education sections to load context quick-actions.
              </p>
            )}
          </div>

          {/* Loader */}
          {jarvisLoading && (
            <div className="flex items-center justify-center gap-2 py-3">
              <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
              <span className="text-xxs text-slate-400">
                {jarvisActionType === 'experience-rewrite' ? 'Rewriting Experience...'
                  : jarvisActionType === 'experience-impact' ? 'Optimizing impact phrasings...'
                  : jarvisActionType === 'experience-metrics' ? 'Quantifying statements...'
                  : jarvisActionType === 'skills-missing' ? 'Scanning job requirements...'
                  : jarvisActionType === 'skills-tech' ? 'Extracting stack tools...'
                  : jarvisActionType === 'summary-generate' ? 'Drafting summary profile...'
                  : jarvisActionType === 'summary-tone' ? 'Improving summary tone...'
                  : jarvisActionType === 'projects-optimize' ? 'Enhancing project phrasings...'
                  : jarvisActionType === 'projects-rewrite' ? 'Rewriting project details...'
                  : jarvisActionType === 'education-format' ? 'Formatting academic records...'
                  : 'Jarvis is processing...'}
              </span>
            </div>
          )}

          {/* Results Display */}
          {!jarvisLoading && jarvisResult && (
            <div className="bg-slate-950 border border-slate-850 rounded-xl p-3.5 space-y-3 animate-fade-in text-xxs">
              <div className="flex justify-between items-center border-b border-slate-900 pb-1.5 mb-1">
                <span className="text-[9px] uppercase font-black tracking-widest text-indigo-400">Jarvis Suggestion</span>
                <button
                  type="button"
                  onClick={() => setJarvisResult(null)}
                  className="text-slate-500 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Text suggestions */}
              {typeof jarvisResult === 'string' && (
                <div className="space-y-3.5">
                  <div 
                    className="text-slate-350 leading-relaxed font-light break-words prose prose-invert max-w-full text-xxs prose-xs"
                    dangerouslySetInnerHTML={{ __html: jarvisResult }}
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (activeSection === 'summary' || activeSection === 'personalInfo') {
                          setValue('personalInfo.summary', jarvisResult, { shouldDirty: true, shouldTouch: true });
                        } else if (activeSection === 'workExperience') {
                          setValue(`workExperience.${jarvisSelectedExpIdx}.description`, jarvisResult, { shouldDirty: true, shouldTouch: true });
                        } else if (activeSection === 'projects') {
                          setValue(`projects.${jarvisSelectedProjIdx}.description`, jarvisResult, { shouldDirty: true, shouldTouch: true });
                        } else if (activeSection === 'education') {
                          setValue(`education.${jarvisSelectedEduIdx}.description`, jarvisResult, { shouldDirty: true, shouldTouch: true });
                        }
                        toast.success("Suggestion applied successfully!");
                        setJarvisResult(null);
                      }}
                      className="flex-grow py-2 px-3 text-[10px] font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-colors cursor-pointer"
                    >
                      Apply Change
                    </button>
                    <button
                      type="button"
                      onClick={() => setJarvisResult(null)}
                      className="py-2 px-3 text-[10px] font-bold text-slate-400 hover:text-white bg-slate-900 border border-slate-800 rounded-xl transition-colors cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}

              {/* Skills suggestion list */}
              {typeof jarvisResult === 'object' && jarvisResult.skills && (
                <div className="space-y-3">
                  <p className="text-[9px] text-slate-400">Click a skill pill to append to your resume:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {jarvisResult.skills.map((sk: string, idx: number) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => addSkillToResume('technical', sk)}
                        className="group flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-slate-300 hover:border-indigo-500 hover:text-indigo-400 transition-colors"
                      >
                        {sk}
                        <Plus className="w-2.5 h-2.5 text-slate-500 group-hover:text-indigo-400" />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setJarvisResult(null)}
                    className="w-full py-1.5 text-[9px] font-bold text-slate-400 hover:text-white bg-slate-900 border border-slate-800 rounded-lg transition-colors cursor-pointer"
                  >
                    Clear Suggestions
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tabs Row */}
      <div className="flex border-b border-slate-900 pb-px gap-1.5 shrink-0 text-xxs font-bold uppercase tracking-wider select-none overflow-x-auto scrollbar-none">
        {tabsList.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as TabType)}
            className={`flex items-center gap-1 px-3 py-2 rounded-t-xl transition-all border-b-2 ${
              activeTab === tab.id
                ? 'border-indigo-500 text-indigo-400 bg-slate-900/30'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Panels Contents */}
      <div className="flex-grow overflow-y-auto pr-1">
        
        {/* ====================================================================
           TAB: CO-PILOT (Summary, Skills, Bullet Optimizer)
           ==================================================================== */}
        {activeTab === 'copilot' && (
          <div className="space-y-6 animate-fade-in duration-200">
            {/* Summary Draft Generator */}
            <div className="space-y-3 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                Summary Generator
              </h4>
              <p className="text-[10px] text-slate-400 leading-relaxed font-light">
                Analyzes your current job title, skills, and experiences to draft an ATS-compliant professional profile statement.
              </p>
              <button
                type="button"
                onClick={handleGenerateSummary}
                disabled={isSummaryLoading}
                className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl disabled:opacity-50 transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
              >
                {isSummaryLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                Draft & Autofill Summary
              </button>
              {summaryError && (
                <p className="text-rose-400 text-[10px] font-medium flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> {summaryError}</p>
              )}
            </div>

            {/* Skills Suggestion Generator */}
            <div className="space-y-3 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Brain className="w-4 h-4 text-indigo-400" />
                Skills Suggestions
              </h4>
              <p className="text-[10px] text-slate-400 leading-relaxed font-light">
                Recommends relevant keywords based on your target job title to help pass ATS parser screenings.
              </p>
              
              {!skillsSuggestions ? (
                <button
                  type="button"
                  onClick={handleSuggestSkills}
                  disabled={isSkillsLoading}
                  className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-slate-300 bg-slate-900/60 border border-slate-800 hover:bg-slate-800 rounded-xl disabled:opacity-50 transition-all cursor-pointer animate-fade-in"
                >
                  {isSkillsLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  Generate Suggested Skills
                </button>
              ) : (
                <div className="space-y-3.5 pt-1 animate-fade-in">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] uppercase font-black tracking-widest text-indigo-400">Click to add skills:</span>
                    <button
                      type="button"
                      onClick={() => setSkillsSuggestions(null)}
                      className="text-slate-500 hover:text-white transition-colors"
                      title="Clear Suggestions"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {skillsSuggestions.technical.length > 0 && (
                    <div className="space-y-1">
                      <h5 className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Technical Skills</h5>
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {skillsSuggestions.technical.map((sk, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => addSkillToResume('technical', sk)}
                            className="group flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full bg-slate-950 border border-slate-850 text-slate-300 hover:border-indigo-500/50 hover:text-indigo-400 transition-colors"
                          >
                            {sk}
                            <Plus className="w-2.5 h-2.5 text-slate-500 group-hover:text-indigo-400" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {skillsSuggestions.soft.length > 0 && (
                    <div className="space-y-1 mt-2">
                      <h5 className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Soft Skills</h5>
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {skillsSuggestions.soft.map((sk, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => addSkillToResume('soft', sk)}
                            className="group flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full bg-slate-950 border border-slate-850 text-slate-300 hover:border-indigo-500/50 hover:text-indigo-400 transition-colors"
                          >
                            {sk}
                            <Plus className="w-2.5 h-2.5 text-slate-500 group-hover:text-indigo-400" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
              {skillsError && (
                <p className="text-rose-400 text-[10px] font-medium flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> {skillsError}</p>
              )}
            </div>

            {/* Bullet Point Optimizer */}
            <div className="space-y-3 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                STAR Bullet Optimizer
              </h4>
              <p className="text-[10px] text-slate-400 leading-relaxed font-light">
                Transforms generic experience bullet points into action-oriented statements following the STAR methodology.
              </p>
              <div className="space-y-2">
                <textarea
                  value={bulletText}
                  onChange={(e) => setBulletText(e.target.value)}
                  rows={2.5}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-600 focus:ring-1 focus:ring-indigo-500 focus:outline-none leading-relaxed"
                  placeholder="e.g., I worked on backend bugs and fixed page speed details."
                />
                <button
                  type="button"
                  onClick={handleOptimizeBullet}
                  disabled={isBulletLoading || !bulletText.trim()}
                  className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-700 rounded-xl disabled:opacity-40 transition-colors border border-slate-700/50 cursor-pointer"
                >
                  {isBulletLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" /> : <Sparkles className="w-3.5 h-3.5" />}
                  Optimize Statement
                </button>
              </div>

              {bulletError && (
                <p className="text-rose-400 text-[10px] font-medium flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> {bulletError}</p>
              )}

              {optimizedBullets.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-2 animate-fade-in">
                  <h5 className="text-[10px] uppercase font-extrabold tracking-wider text-indigo-400">STAR Improvements:</h5>
                  <div className="space-y-2 text-[10px]">
                    {optimizedBullets.map((bullet, idx) => (
                      <div key={idx} className="p-3 bg-slate-950 border border-slate-850 rounded-xl hover:border-indigo-500/50 transition-colors flex justify-between gap-2.5">
                        <span className="text-slate-300 leading-relaxed">{bullet}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(bullet);
                            toast.success('Copied suggestion to clipboard!');
                          }}
                          title="Copy to clipboard"
                          className="text-slate-500 hover:text-white transition-colors self-start p-1 bg-slate-900 rounded hover:bg-slate-800 cursor-pointer"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Metrics Optimization / Quantification suggestions */}
            <div className="space-y-3 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-indigo-400" />
                Metrics Optimization
              </h4>
              <p className="text-[10px] text-slate-400 leading-relaxed font-light">
                Analyzes your experience descriptions and suggests metric-focused improvements (e.g. percentages, scale, dollar amounts).
              </p>
              
              {!quantifySuggestions ? (
                <button
                  type="button"
                  onClick={handleQuantify}
                  disabled={isQuantifyLoading}
                  className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-slate-300 bg-slate-900/60 border border-slate-800 hover:bg-slate-800 rounded-xl disabled:opacity-50 transition-all cursor-pointer animate-fade-in"
                >
                  {isQuantifyLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <TrendingUp className="w-3.5 h-3.5 text-indigo-400" />}
                  Analyze Achievements for Metrics
                </button>
              ) : (
                <div className="space-y-3.5 pt-1 animate-fade-in">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] uppercase font-black tracking-widest text-indigo-400">Quantification suggestions:</span>
                    <button
                      type="button"
                      onClick={() => setQuantifySuggestions(null)}
                      className="text-slate-500 hover:text-white transition-colors"
                      title="Clear Suggestions"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {quantifySuggestions.length === 0 ? (
                    <p className="text-[10px] text-slate-400 italic font-light">No achievements found to analyze. Add bullet points under Work Experience first.</p>
                  ) : (
                    <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                      {quantifySuggestions.map((item, idx) => (
                        <div key={idx} className="p-3 bg-slate-950 border border-slate-850 rounded-xl space-y-2 text-[10px] hover:border-indigo-500/30 transition-colors">
                          <div className="flex justify-between items-start gap-2 border-b border-slate-900 pb-1.5">
                            <div>
                              <span className="text-[8px] font-black text-slate-500 uppercase">
                                {item.companyName} — {item.positionTitle}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => applyQuantifiedBullet(item.expIndex, item.bulletIndex, item.suggestion)}
                              className="text-[8px] font-bold text-white bg-indigo-600 hover:bg-indigo-500 px-2 py-0.5 rounded transition-all cursor-pointer select-none shrink-0"
                            >
                              Apply Suggestion
                            </button>
                          </div>
                          
                          <div className="space-y-1">
                            <p className="text-slate-505 italic"><span className="font-semibold text-slate-600">Original:</span> &quot;{item.original}&quot;</p>
                            <p className="text-slate-300 font-light"><span className="font-semibold text-indigo-400">Suggestion:</span> &quot;{item.suggestion}&quot;</p>
                          </div>

                          {item.metrics && item.metrics.length > 0 && (
                            <div className="pt-1.5 border-t border-slate-900/60">
                              <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wide">Suggested Metrics:</span>
                              <ul className="list-disc pl-3 text-[9px] text-slate-400 space-y-0.5 mt-1 font-light">
                                {item.metrics.map((m, mIdx) => (
                                  <li key={mIdx}>{m}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {quantifyError && (
                <p className="text-rose-400 text-[10px] font-medium flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> {quantifyError}</p>
              )}
            </div>
          </div>
        )}

        {/* ====================================================================
           TAB: ATS & TAILOR
           ==================================================================== */}
        {activeTab === 'ats' && (
          <div className="space-y-6 animate-fade-in duration-200">
            {/* Input job description */}
            <div className="space-y-3 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-indigo-400" />
                ATS Parser Scoring
              </h4>
              <p className="text-[10px] text-slate-400 leading-relaxed font-light">
                Analyze your resume criteria against target job listings to identify keyword gaps and score compatibility.
              </p>
              <div className="space-y-2">
                <textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  rows={3.5}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-600 focus:ring-1 focus:ring-indigo-500 focus:outline-none leading-relaxed"
                  placeholder="Paste target Job Description details here..."
                />
                <button
                  type="button"
                  onClick={handleAtsAndTailor}
                  disabled={isAtsLoading || !jobDescription.trim()}
                  className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl disabled:opacity-40 transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
                >
                  {isAtsLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Brain className="w-3.5 h-3.5" />}
                  Analyze & Suggest Edits
                </button>
              </div>
              {atsError && (
                <p className="text-rose-400 text-[10px] font-medium flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> {atsError}</p>
              )}
            </div>

            {/* ATS Score card results */}
            {atsResult && (() => {
              const overallScore = atsResult.overallScore !== undefined ? atsResult.overallScore : (atsResult.score !== undefined ? atsResult.score : 0);
              return (
                <div className="space-y-4 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl animate-fade-in">
                  {/* Overall Score Dial */}
                  <div className="flex flex-col items-center justify-center p-6 bg-slate-950/40 border border-slate-900/60 rounded-2xl">
                    <div className="relative w-28 h-28 flex items-center justify-center">
                      <svg className="w-full h-full transform -rotate-90">
                        <circle
                          cx="56"
                          cy="56"
                          r="48"
                          className="stroke-slate-800"
                          strokeWidth="8"
                          fill="transparent"
                        />
                        <circle
                          cx="56"
                          cy="56"
                          r="48"
                          className={`${
                            overallScore >= 80 ? 'stroke-emerald-500' : overallScore >= 60 ? 'stroke-amber-500' : 'stroke-rose-500'
                          } transition-all duration-1000 ease-out`}
                          strokeWidth="8"
                          fill="transparent"
                          strokeDasharray={2 * Math.PI * 48}
                          strokeDashoffset={2 * Math.PI * 48 * (1 - overallScore / 100)}
                          strokeLinecap="round"
                        />
                      </svg>
                      <div className="absolute flex flex-col items-center justify-center">
                        <span className="text-2xl font-black text-white">{overallScore}%</span>
                        <span className="text-[8px] font-bold uppercase tracking-widest text-slate-400">Match</span>
                      </div>
                    </div>
                    <div className="text-center mt-3">
                      <h5 className="text-xs font-bold text-slate-200">ATS Match Index</h5>
                      <p className="text-[10px] text-slate-400 mt-1 font-light leading-relaxed max-w-[220px]">
                        {overallScore >= 80 
                          ? 'Excellent match! Your resume is highly optimized for this role.' 
                          : overallScore >= 60 
                          ? 'Good alignment. Add a few missing keywords to cross the 80% threshold.' 
                          : 'Weak alignment. Review the prioritized checklist and skills below.'}
                      </p>
                    </div>
                  </div>

                  {/* Sub-scores metrics grid */}
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { label: 'Formatting', value: atsResult.formattingScore },
                      { label: 'Hard Skills', value: atsResult.hardSkillsScore },
                      { label: 'Soft Skills', value: atsResult.softSkillsScore },
                      { label: 'Impact / STAR', value: atsResult.impactScore },
                      { label: 'Readability', value: atsResult.readabilityScore },
                    ].map((sub, idx) => {
                      const val = sub.value !== undefined ? sub.value : 0;
                      const colorClass = val >= 80 ? 'bg-emerald-500' : val >= 60 ? 'bg-amber-500' : 'bg-rose-500';
                      return (
                        <div key={idx} className="bg-slate-950/30 border border-slate-900/40 p-2.5 rounded-xl space-y-1">
                          <div className="flex justify-between items-center text-[10px]">
                            <span className="font-semibold text-slate-450 text-[9px]">{sub.label}</span>
                            <span className="font-bold text-white">{val}%</span>
                          </div>
                          <div className="w-full bg-slate-800/60 rounded-full h-1.5 overflow-hidden">
                            <div className={`${colorClass} h-full transition-all duration-500`} style={{ width: `${val}%` }}></div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* PDF Compatibility Checklist */}
                  {atsResult.pdfCompatibility && (
                    <div className="space-y-2.5 p-3.5 bg-slate-950/20 border border-slate-900 rounded-xl">
                      <div className="flex items-center justify-between border-b border-slate-850 pb-2">
                        <h5 className="text-[10px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-1.5">
                          <FileText className="w-3.5 h-3.5 text-indigo-400" /> PDF Parser Checks:
                        </h5>
                        <span className={`text-[8px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                          atsResult.pdfCompatibility.passed 
                            ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400' 
                            : 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
                        }`}>
                          {atsResult.pdfCompatibility.passed ? 'COMPATIBLE' : 'ISSUES DETECTED'}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {atsResult.pdfCompatibility.checks?.map((check: any, idx: number) => {
                          const isPass = check.status === 'pass';
                          const isWarn = check.status === 'warning';
                          return (
                            <div key={idx} className="flex items-start gap-2.5 text-[10px] leading-relaxed">
                              {isPass ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                              ) : isWarn ? (
                                <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                              ) : (
                                <X className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                              )}
                              <div>
                                <span className="font-semibold text-slate-200">{check.label}</span>
                                <p className="text-[9px] text-slate-400 font-light mt-0.5">{check.tip}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Keyword Density Analysis Chart */}
                  {atsResult.keywordMatch && (
                    <div className="space-y-3 p-3.5 bg-slate-950/20 border border-slate-900 rounded-xl">
                      <h5 className="text-[10px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-1.5 border-b border-slate-850 pb-2">
                        <TrendingUp className="w-3.5 h-3.5 text-indigo-400" /> Keyword Density analysis:
                      </h5>
                      {atsResult.keywordMatch.matched?.length > 0 ? (
                        <div className="space-y-2.5">
                          {atsResult.keywordMatch.matched.map((item: any, idx: number) => {
                            const isIdeal = item.density >= 2.0 && item.density <= 4.0;
                            const densityColor = isIdeal ? 'text-emerald-400' : item.density > 4.0 ? 'text-amber-400' : 'text-slate-400';
                            const barWidth = Math.min(100, (item.density / 6.0) * 100);
                            return (
                              <div key={idx} className="space-y-1">
                                <div className="flex justify-between items-center text-[10px]">
                                  <span className="font-semibold text-slate-200">{item.keyword}</span>
                                  <div className="flex items-center gap-2">
                                    <span className="text-[8px] text-slate-400">{item.count} {item.count === 1 ? 'match' : 'matches'}</span>
                                    <span className={`font-bold text-[9px] ${densityColor}`}>{item.density}% density</span>
                                    {isIdeal && (
                                      <span className="text-[7px] bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-semibold px-1 rounded">IDEAL</span>
                                    )}
                                  </div>
                                </div>
                                <div className="relative w-full bg-slate-800/40 rounded-full h-1.5 overflow-hidden">
                                  <div className="absolute left-[33.3%] right-[33.3%] top-0 bottom-0 bg-slate-700/20 border-l border-r border-slate-700/35 z-0" />
                                  <div 
                                    className={`h-full ${isIdeal ? 'bg-emerald-500' : item.density > 4.0 ? 'bg-amber-500' : 'bg-indigo-500'} transition-all duration-500 relative z-10`}
                                    style={{ width: `${barWidth}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <p className="text-[10px] text-slate-500 italic">No matching keywords detected.</p>
                      )}
                    </div>
                  )}

                  {/* Prioritized Missing Keywords */}
                  {atsResult.keywordMatch?.missing?.length > 0 && (
                    <div className="space-y-2 p-3.5 bg-slate-950/20 border border-slate-900 rounded-xl">
                      <h5 className="text-[10px] uppercase font-black tracking-widest text-rose-400 flex items-center gap-1.5 border-b border-slate-850 pb-2">
                        <AlertCircle className="w-3.5 h-3.5 text-rose-400" /> Prioritized Missing Keywords:
                      </h5>
                      <p className="text-[9px] text-slate-400 font-light pb-1">Click a keyword to instantly add it to your profile skills.</p>
                      <div className="flex flex-wrap gap-1.5">
                        {atsResult.keywordMatch.missing.map((wordObj: any, idx: number) => {
                          const priority = wordObj.priority || 'medium';
                          const priorityColor = priority === 'high' 
                            ? 'bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:border-rose-500/50 hover:bg-rose-500/20' 
                            : priority === 'medium'
                            ? 'bg-amber-500/10 border border-amber-500/20 text-amber-400 hover:border-amber-500/50 hover:bg-amber-500/20'
                            : 'bg-slate-500/10 border border-slate-500/25 text-slate-400 hover:border-slate-500/50 hover:bg-slate-500/20';
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => addSkillToResume(priority === 'high' || idx % 2 === 0 ? 'technical' : 'soft', wordObj.keyword)}
                              className={`group flex items-center gap-1 text-[9px] px-2.5 py-1 rounded-full border transition-all font-semibold cursor-pointer ${priorityColor}`}
                              title={`Add '${wordObj.keyword}' to skills`}
                            >
                              {wordObj.keyword}
                              <span className="text-[7px] uppercase opacity-70 px-1 rounded bg-slate-950/50">{priority}</span>
                              <Plus className="w-2.5 h-2.5 shrink-0 opacity-70 group-hover:opacity-100 transition-colors" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Benchmark Card */}
                  {atsResult.benchmark && (
                    <div className="p-3.5 bg-gradient-to-br from-indigo-950/25 to-slate-900/30 border border-slate-900 rounded-xl space-y-2">
                      <div className="flex justify-between items-center border-b border-slate-850 pb-2">
                        <h5 className="text-[10px] uppercase font-black tracking-widest text-slate-400">Sector Benchmarking</h5>
                        <span className="text-[9px] font-black text-indigo-400">Top {100 - atsResult.benchmark.percentile}% of Candidates</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-center bg-slate-950/40 border border-slate-900 rounded-xl p-2 shrink-0">
                          <span className="text-lg font-black text-white">{atsResult.benchmark.percentile}th</span>
                          <p className="text-[8px] text-slate-400 uppercase tracking-wider font-bold">Percentile</p>
                        </div>
                        <p className="text-[10px] text-slate-300 font-light leading-relaxed">
                          {atsResult.benchmark.comparisonText}
                        </p>
                      </div>
                      {atsResult.benchmark.strengths?.length > 0 && (
                        <div className="space-y-1 pt-1.5 border-t border-slate-900">
                          <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-wide">Key Strengths</span>
                          <ul className="list-disc pl-4 text-[9px] text-slate-400 space-y-0.5 leading-relaxed font-light">
                            {atsResult.benchmark.strengths.map((str: string, idx: number) => <li key={idx}>{str}</li>)}
                          </ul>
                        </div>
                      )}
                      {atsResult.benchmark.gaps?.length > 0 && (
                        <div className="space-y-1 pt-1.5 border-t border-slate-900">
                          <span className="text-[9px] font-bold text-rose-400 uppercase tracking-wide">Optimization Gaps</span>
                          <ul className="list-disc pl-4 text-[9px] text-slate-400 space-y-0.5 leading-relaxed font-light">
                            {atsResult.benchmark.gaps.map((gap: string, idx: number) => <li key={idx}>{gap}</li>)}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {/* AI Suggestions / Recommendations */}
                  {atsResult.aiSuggestions?.length > 0 && (
                    <div className="space-y-2.5 pt-2 border-t border-slate-900/60">
                      <h5 className="text-[10px] uppercase font-black tracking-widest text-indigo-400">Smart AI Recommendations:</h5>
                      <div className="space-y-2">
                        {atsResult.aiSuggestions.map((sug: any, idx: number) => (
                          <div key={idx} className="p-3 bg-slate-950 border border-slate-900 rounded-xl space-y-1.5">
                            <div className="flex justify-between items-center">
                              <span className={`text-[8px] uppercase tracking-widest font-black px-1.5 py-0.5 rounded ${
                                sug.category === 'keywords' 
                                  ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                                  : sug.category === 'impact'
                                  ? 'bg-indigo-500/10 border border-indigo-500/20 text-indigo-400'
                                  : sug.category === 'formatting'
                                  ? 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                                  : 'bg-slate-500/10 border border-slate-500/20 text-slate-400'
                              }`}>
                                {sug.category}
                              </span>
                              {sug.fieldPath && (
                                <button
                                  type="button"
                                  onClick={() => applySuggestion(sug.fieldPath, sug.suggestionText)}
                                  className="text-[9px] font-bold text-white bg-indigo-600 hover:bg-indigo-500 px-2 py-0.5 rounded transition-all cursor-pointer"
                                >
                                  Apply Fix
                                </button>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-200 font-semibold">{sug.tip}</p>
                            <p className="text-[9.5px] text-slate-400 italic bg-slate-900/50 p-2 rounded-lg border border-slate-900/40 leading-relaxed font-light">
                              {sug.suggestionText}
                            </p>
                            {sug.fieldPath && (
                              <div className="text-[8px] text-slate-500 uppercase font-semibold">
                                Target: {getFieldLabel(sug.fieldPath)}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Resume Tailor recommendations */}
            {tailorResult && (
              <div className="space-y-4 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl animate-fade-in">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5 border-b border-slate-800 pb-3">
                  <Sparkles className="w-4 h-4 text-indigo-400" /> Suggested Tailoring
                </h4>

                {/* Suggested Title */}
                {tailorResult.suggestedTitle && tailorResult.suggestedTitle !== resumeTitle && (
                  <div className="space-y-1.5 p-3 bg-slate-950 border border-slate-850 rounded-xl">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-black uppercase text-indigo-400">Target Role Title:</span>
                      <button
                        type="button"
                        onClick={() => applyTailoredField('personalInfo.title', tailorResult.suggestedTitle)}
                        className="text-[9px] font-bold text-white bg-indigo-600 hover:bg-indigo-500 px-2 py-0.5 rounded transition-all cursor-pointer"
                      >
                        Apply Title
                      </button>
                    </div>
                    <p className="text-xs text-slate-200 font-bold mt-1">{tailorResult.suggestedTitle}</p>
                  </div>
                )}

                {/* Suggested Summary */}
                {tailorResult.suggestedSummary && (
                  <div className="space-y-1.5 p-3 bg-slate-950 border border-slate-850 rounded-xl">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-black uppercase text-indigo-400">Tailored Summary Statement:</span>
                      <button
                        type="button"
                        onClick={() => applyTailoredField('personalInfo.summary', tailorResult.suggestedSummary)}
                        className="text-[9px] font-bold text-white bg-indigo-600 hover:bg-indigo-500 px-2 py-0.5 rounded transition-all cursor-pointer"
                      >
                        Apply Summary
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-300 leading-relaxed font-light mt-1 whitespace-pre-line">{tailorResult.suggestedSummary}</p>
                  </div>
                )}

                {/* Tailored experience bullets */}
                {tailorResult.tailoredBullets && tailorResult.tailoredBullets.length > 0 && (
                  <div className="space-y-2">
                    <h5 className="text-[9px] font-black uppercase text-indigo-400 tracking-wider">Experience Bullet Alignments:</h5>
                    <div className="space-y-2">
                      {tailorResult.tailoredBullets.map((bullet, idx) => (
                        <div key={idx} className="p-3 bg-slate-950 border border-slate-850 rounded-xl space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-[8px] font-black text-slate-500 uppercase">Item #{bullet.index + 1} Bullet Edit:</span>
                            <button
                              type="button"
                              onClick={() => applyTailoredBullet(bullet.index, bullet.suggested)}
                              className="text-[8px] font-bold text-white bg-emerald-600 hover:bg-emerald-500 px-2 py-0.5 rounded transition-all cursor-pointer"
                            >
                              Overwrite Bullet
                            </button>
                          </div>
                          <div className="text-[9px] space-y-1">
                            <div className="text-slate-500 italic flex items-center gap-1">Original: <span className="line-through">{bullet.original}</span></div>
                            <div className="text-emerald-400 flex items-center gap-1">Suggested: <span>{bullet.suggested}</span></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ====================================================================
           TAB: ATS SKILL GAP ANALYZER
           ==================================================================== */}
        {activeTab === 'skill-gap' && (() => {
          // Compute coverage per category from result + current resume skills
          const computeCoverage = (result: SkillGapResult) => {
            const currentTech: string[] = watch('skills.technicalSkills') || [];
            const currentSoft: string[] = watch('skills.softSkills') || [];
            const allCurrentLower = [...currentTech, ...currentSoft].map(s => s.trim().toLowerCase());
            const resumeText = JSON.stringify(getValues()).toLowerCase();
            const allRecs = [...result.criticalMissing, ...result.importantMissing, ...result.niceToHave];
            const cats = [
              { key: 'technical' as const, label: 'Technical Skills', color: 'indigo' },
              { key: 'soft' as const, label: 'Soft Skills', color: 'purple' },
              { key: 'domain' as const, label: 'Domain Knowledge', color: 'amber' },
              { key: 'tool' as const, label: 'Tools & Platforms', color: 'cyan' },
            ];
            return cats.map(({ key, label, color }) => {
              const catRecs = allRecs.filter(s => s.category === key);
              if (catRecs.length === 0) return { key, label, color, coverage: 100, present: 0, total: 0 };
              const present = catRecs.filter(s =>
                allCurrentLower.includes(s.skill.trim().toLowerCase()) ||
                resumeText.includes(s.skill.trim().toLowerCase())
              ).length;
              const coverage = Math.round((present / catRecs.length) * 100);
              return { key, label, color, coverage, present, total: catRecs.length };
            });
          };

          const coverage = atsSkillGapResult ? computeCoverage(atsSkillGapResult) : [];
          const matchPct = atsSkillGapResult?.keywordMatchPercentage ?? 0;
          const matchColor = matchPct >= 75 ? 'text-emerald-400' : matchPct >= 50 ? 'text-amber-400' : 'text-rose-400';
          const matchBarColor = matchPct >= 75 ? 'bg-emerald-500' : matchPct >= 50 ? 'bg-amber-500' : 'bg-rose-500';

          // Helper to get coverage bar color class
          const covColor = (pct: number) => pct >= 75 ? 'bg-emerald-500' : pct >= 50 ? 'bg-amber-500' : 'bg-rose-500';
          const covText = (pct: number) => pct >= 75 ? 'text-emerald-400' : pct >= 50 ? 'text-amber-400' : 'text-rose-400';

          // Section label display
          const sectionLabel: Record<string, string> = {
            skills: 'Skills Section',
            experience: 'Experience Bullet',
            summary: 'Professional Summary',
            projects: 'Project Description',
            certifications: 'Certifications',
          };

          // Render a single collapsible skill card
          const renderSkillCard = (rec: SkillGapRecommendation, priorityKey: string, borderColor: string, bgColor: string, badgeColor: string) => {
            const cardKey = `${priorityKey}-${rec.skill}`;
            const isExpanded = expandedSkillKey === cardKey;
            const isAdded = (() => {
              const tech: string[] = getValues('skills.technicalSkills') || [];
              const soft: string[] = getValues('skills.softSkills') || [];
              return [...tech, ...soft].some(s => s.trim().toLowerCase() === rec.skill.trim().toLowerCase());
            })();

            return (
              <div
                key={cardKey}
                className={`rounded-xl border transition-all duration-300 ${isAdded ? 'border-emerald-500/30 bg-emerald-500/5' : `${borderColor} ${bgColor}`} overflow-hidden`}
              >
                {/* Card header */}
                <div
                  className="flex items-center justify-between px-3.5 py-2.5 cursor-pointer select-none"
                  onClick={() => setExpandedSkillKey(isExpanded ? null : cardKey)}
                  role="button"
                  aria-expanded={isExpanded}
                  aria-label={`Toggle details for ${rec.skill}`}
                  tabIndex={0}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpandedSkillKey(isExpanded ? null : cardKey); } }}
                >
                  <div className="flex items-center gap-2 flex-grow min-w-0">
                    <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded border flex-shrink-0 ${badgeColor}`}>
                      {rec.category}
                    </span>
                    <span className="text-[10px] font-bold text-slate-200 truncate">{rec.skill}</span>
                    {isAdded && (
                      <span className="text-[8px] font-black text-emerald-400 flex items-center gap-0.5 flex-shrink-0">
                        <Check className="w-2.5 h-2.5" /> Added
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {/* Confidence bar mini */}
                    <div className="hidden sm:flex items-center gap-1.5">
                      <div className="w-14 h-1 bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-500 transition-all duration-500" style={{ width: `${rec.confidence}%` }} />
                      </div>
                      <span className="text-[8px] text-slate-500 font-mono">{rec.confidence}%</span>
                    </div>
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); handleAddSkillFromGap(rec.skill, rec.category); }}
                      disabled={isAdded}
                      aria-label={`Add ${rec.skill} to skills`}
                      className={`text-[8px] font-bold px-2 py-0.5 rounded-lg transition-all flex items-center gap-0.5 focus:ring-1 focus:ring-indigo-500 focus-visible:outline-none ${isAdded ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 cursor-not-allowed opacity-60' : 'text-white bg-indigo-600 hover:bg-indigo-500 cursor-pointer'}`}
                    >
                      {isAdded ? <Check className="w-2.5 h-2.5" /> : <Plus className="w-2.5 h-2.5" />}
                      {isAdded ? 'Added' : 'Add'}
                    </button>
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-slate-500" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-500" />}
                  </div>
                </div>

                {/* Expanded placement details */}
                {isExpanded && (
                  <div className="px-3.5 pb-3.5 space-y-2.5 border-t border-slate-800/60 pt-2.5 animate-fade-in">
                    <p className="text-[9px] text-slate-500 uppercase font-black tracking-widest">Smart Placement Recommendations</p>
                    {rec.placement.map((p, pIdx) => (
                      <div key={pIdx} className="p-2.5 bg-slate-950/60 border border-slate-800/60 rounded-xl space-y-1.5">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/25 text-indigo-400">
                            {sectionLabel[p.section] || p.section}
                          </span>
                        </div>
                        <p className="text-[9.5px] text-slate-300 leading-relaxed font-light">{p.reason}</p>
                        {p.example && (
                          <p className="text-[9px] text-emerald-400 italic bg-emerald-500/5 border border-emerald-500/10 rounded-lg p-2 leading-relaxed">
                            ✏️ &quot;{p.example}&quot;
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          };

          return (
            <div className="space-y-5 animate-fade-in duration-200">

              {/* ── Header ─── */}
              <div className="p-4 bg-gradient-to-br from-emerald-950/30 to-slate-900/20 border border-slate-900 rounded-2xl space-y-1">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-emerald-400" />
                  <h4 className="text-xs font-black uppercase tracking-wider text-white">ATS Skill Gap Analyzer</h4>
                </div>
                <p className="text-[10px] text-slate-400 font-light leading-relaxed">
                  Paste a job description to identify exactly which skills are missing from your resume and where to add them for maximum ATS impact.
                </p>
              </div>

              {/* ── JD Input Panel ─── */}
              <div className="space-y-3 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl">
                <div className="flex items-center justify-between">
                  <label htmlFor="skill-gap-jd" className="text-[9px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-1">
                    <FileText className="w-3 h-3" /> Job Description
                  </label>
                  {skillGapJD.trim() && (
                    <button
                      type="button"
                      onClick={() => { setSkillGapJD(''); setAtsSkillGapResult(null); setSkillGapError(null); }}
                      aria-label="Clear job description"
                      className="text-[8px] font-bold text-slate-500 hover:text-rose-400 transition-colors cursor-pointer flex items-center gap-0.5 focus:ring-1 focus:ring-indigo-500 focus-visible:outline-none rounded"
                    >
                      <X className="w-3 h-3" /> Clear
                    </button>
                  )}
                </div>
                <textarea
                  id="skill-gap-jd"
                  value={skillGapJD}
                  onChange={e => setSkillGapJD(e.target.value)}
                  rows={4}
                  maxLength={25000}
                  disabled={isSkillGapLoading}
                  aria-label="Paste job description here"
                  placeholder="Paste the full job description here to discover missing skills and improve ATS compatibility..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-[10px] text-white placeholder-slate-600 focus:ring-1 focus:ring-indigo-500 focus:outline-none leading-relaxed resize-none disabled:opacity-60"
                />
                {skillGapJD.length > 20000 && (
                  <p className="text-[8px] text-amber-400">Large job description ({skillGapJD.length.toLocaleString()} chars). May affect response quality.</p>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    id="skill-gap-analyze-btn"
                    onClick={() => handleRunSkillGapAnalysis(false)}
                    disabled={isSkillGapLoading || !skillGapJD.trim()}
                    aria-label="Analyze skill gaps"
                    aria-busy={isSkillGapLoading}
                    className="flex-grow flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl disabled:opacity-40 transition-all shadow-md shadow-emerald-600/10 cursor-pointer focus:ring-2 focus:ring-emerald-500 focus-visible:outline-none"
                  >
                    {isSkillGapLoading ? (
                      <><Loader2 className="w-3.5 h-3.5 animate-spin" />Analyzing...</>
                    ) : (
                      <><Target className="w-3.5 h-3.5" />Analyze Skill Gaps</>
                    )}
                  </button>
                  {atsSkillGapResult && !isSkillGapLoading && (
                    <button
                      type="button"
                      onClick={() => handleRunSkillGapAnalysis(true)}
                      aria-label="Reanalyze skill gaps (bypass cache)"
                      className="flex items-center gap-1 px-3 py-2.5 text-[9px] font-bold text-indigo-400 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded-xl transition-all cursor-pointer flex-shrink-0 focus:ring-2 focus:ring-indigo-500 focus-visible:outline-none"
                    >
                      <RefreshCw className="w-3 h-3" /> Reanalyze
                    </button>
                  )}
                </div>
              </div>

              {/* ── Empty State ─── */}
              {!skillGapJD.trim() && !atsSkillGapResult && !isSkillGapLoading && (
                <div className="bg-slate-950/40 border border-dashed border-slate-800/80 rounded-2xl p-8 text-center flex flex-col items-center gap-3 group hover:border-emerald-500/30 transition-all duration-300 animate-fade-in">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center group-hover:bg-emerald-500/20 transition-all">
                    <Target className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold text-slate-200">Paste a Job Description</h4>
                    <p className="text-[10px] text-slate-500 max-w-[240px] leading-relaxed font-light">
                      Discover missing skills and improve ATS compatibility by analyzing your resume against a target job description.
                    </p>
                  </div>
                </div>
              )}

              {/* ── Error ─── */}
              {skillGapError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 rounded-xl text-xs flex items-center gap-2 animate-fade-in">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{skillGapError}</span>
                </div>
              )}

              {/* ── Shimmer skeleton loading ─── */}
              {isSkillGapLoading && (
                <div className="space-y-4" aria-busy="true" aria-live="polite">
                  <span className="sr-only">Analyzing skill gaps against job description, please wait...</span>
                  {/* Score bar skeleton */}
                  <div className="h-16 w-full rounded-2xl shimmer-effect opacity-60" />
                  {/* Coverage grid skeleton */}
                  <div className="grid grid-cols-2 gap-3">
                    {[1, 2, 3, 4].map(i => (
                      <div key={i} className="h-14 rounded-xl shimmer-effect opacity-55" />
                    ))}
                  </div>
                  {/* Skill cards skeleton */}
                  {[1, 2, 3].map(i => (
                    <div key={i} className="h-12 rounded-xl shimmer-effect opacity-60" />
                  ))}
                </div>
              )}

              {/* ── Results ─── */}
              {!isSkillGapLoading && atsSkillGapResult && (
                <div className="space-y-5">

                  {/* Match Score + Confidence */}
                  <div className="p-4 bg-slate-900/30 border border-slate-900 rounded-2xl space-y-3 relative overflow-hidden">
                    <div className="absolute top-[-40px] right-[-40px] w-24 h-24 bg-emerald-500/8 rounded-full blur-2xl pointer-events-none" />
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[8px] uppercase font-black tracking-widest text-slate-500">Keyword Match</p>
                        <span className={`text-2xl font-black font-mono ${matchColor}`}>{matchPct}%</span>
                      </div>
                      <div className="text-right">
                        <p className="text-[8px] uppercase font-black tracking-widest text-slate-500">AI Confidence</p>
                        <span className="text-2xl font-black font-mono text-slate-300">{atsSkillGapResult.confidenceScore}</span>
                      </div>
                    </div>
                    <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full ${matchBarColor} transition-all duration-700 rounded-full`}
                        style={{ width: `${matchPct}%` }}
                        role="progressbar"
                        aria-valuenow={matchPct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`Keyword match percentage: ${matchPct}%`}
                      />
                    </div>
                    <p className="text-[9.5px] text-slate-400 leading-relaxed font-light">{atsSkillGapResult.summary}</p>
                  </div>

                  {/* Coverage Dashboard */}
                  <div className="p-4 bg-slate-900/20 border border-slate-900 rounded-2xl space-y-3">
                    <h5 className="text-[9px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-1.5">
                      <TrendingUp className="w-3 h-3 text-indigo-400" /> Category Coverage Dashboard
                    </h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {coverage.map(cat => (
                        <div key={cat.key} className="bg-slate-950/40 border border-slate-900/60 p-2.5 rounded-xl space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="text-[9px] font-bold text-slate-300">{cat.label}</span>
                            <span className={`text-[9px] font-black font-mono ${covText(cat.coverage)}`}>
                              {cat.total === 0 ? '✓' : `${cat.coverage}%`}
                            </span>
                          </div>
                          <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-full ${covColor(cat.coverage)} transition-all duration-700 rounded-full`}
                              style={{ width: `${cat.total === 0 ? 100 : cat.coverage}%` }}
                            />
                          </div>
                          {cat.total > 0 && (
                            <p className="text-[8px] text-slate-500">
                              {cat.present}/{cat.total} gaps addressed
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Bulk Actions */}
                  <div className="flex flex-wrap gap-2">
                    {atsSkillGapResult.criticalMissing.length > 0 && (
                      <button
                        type="button"
                        onClick={handleAddAllCriticalSkills}
                        aria-label="Add all critical missing skills to resume"
                        className="flex items-center gap-1.5 px-3 py-2 text-[9px] font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl transition-all cursor-pointer focus:ring-2 focus:ring-rose-500 focus-visible:outline-none"
                      >
                        <Plus className="w-3 h-3" /> Add All Critical Skills
                      </button>
                    )}
                    {atsSkillGapResult.importantMissing.length > 0 && (
                      <button
                        type="button"
                        onClick={handleAddAllImportantSkills}
                        aria-label="Add all important missing skills to resume"
                        className="flex items-center gap-1.5 px-3 py-2 text-[9px] font-bold text-white bg-amber-600 hover:bg-amber-500 rounded-xl transition-all cursor-pointer focus:ring-2 focus:ring-amber-500 focus-visible:outline-none"
                      >
                        <Plus className="w-3 h-3" /> Add All Important Skills
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleCopySkillGapSuggestions}
                      aria-label="Copy all suggestions to clipboard"
                      className="flex items-center gap-1.5 px-3 py-2 text-[9px] font-bold text-slate-300 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded-xl transition-all cursor-pointer focus:ring-2 focus:ring-indigo-500 focus-visible:outline-none"
                    >
                      <Copy className="w-3 h-3" /> Copy Suggestions
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadSkillGapReport}
                      aria-label="Download skill gap report as text file"
                      className="flex items-center gap-1.5 px-3 py-2 text-[9px] font-bold text-slate-300 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded-xl transition-all cursor-pointer focus:ring-2 focus:ring-indigo-500 focus-visible:outline-none"
                    >
                      <Download className="w-3 h-3" /> Download Report
                    </button>
                  </div>

                  {/* Critical Missing Skills */}
                  {atsSkillGapResult.criticalMissing.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 px-1">
                        <span className="w-2 h-2 rounded-full bg-rose-500 flex-shrink-0" />
                        <h5 className="text-[9px] uppercase font-black tracking-widest text-rose-400">
                          Critical Missing Skills ({atsSkillGapResult.criticalMissing.length})
                        </h5>
                        <span className="text-[8px] text-slate-500 font-light">Blocking ATS pass</span>
                      </div>
                      <div className="space-y-1.5">
                        {atsSkillGapResult.criticalMissing.map(rec =>
                          renderSkillCard(rec, 'critical', 'border-rose-900/50', 'bg-rose-950/20', 'bg-rose-500/10 border-rose-500/20 text-rose-400')
                        )}
                      </div>
                    </div>
                  )}

                  {/* Important Missing Skills */}
                  {atsSkillGapResult.importantMissing.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 px-1">
                        <span className="w-2 h-2 rounded-full bg-amber-500 flex-shrink-0" />
                        <h5 className="text-[9px] uppercase font-black tracking-widest text-amber-400">
                          Important Skills ({atsSkillGapResult.importantMissing.length})
                        </h5>
                        <span className="text-[8px] text-slate-500 font-light">Significantly improves chances</span>
                      </div>
                      <div className="space-y-1.5">
                        {atsSkillGapResult.importantMissing.map(rec =>
                          renderSkillCard(rec, 'important', 'border-amber-900/40', 'bg-amber-950/15', 'bg-amber-500/10 border-amber-500/20 text-amber-400')
                        )}
                      </div>
                    </div>
                  )}

                  {/* Nice-to-Have Skills */}
                  {atsSkillGapResult.niceToHave.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 px-1">
                        <span className="w-2 h-2 rounded-full bg-slate-500 flex-shrink-0" />
                        <h5 className="text-[9px] uppercase font-black tracking-widest text-slate-400">
                          Nice-to-Have ({atsSkillGapResult.niceToHave.length})
                        </h5>
                        <span className="text-[8px] text-slate-500 font-light">Differentiators</span>
                      </div>
                      <div className="space-y-1.5">
                        {atsSkillGapResult.niceToHave.map(rec =>
                          renderSkillCard(rec, 'nice', 'border-slate-800/50', 'bg-slate-900/20', 'bg-slate-500/10 border-slate-500/25 text-slate-400')
                        )}
                      </div>
                    </div>
                  )}

                  {/* Keyword Insights */}
                  {(atsSkillGapResult.strongKeywords.length > 0 || atsSkillGapResult.missingKeywords.length > 0 || atsSkillGapResult.overusedKeywords.length > 0) && (
                    <div className="p-4 bg-slate-900/20 border border-slate-900 rounded-2xl space-y-3">
                      <h5 className="text-[9px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-1.5">
                        <TrendingUp className="w-3 h-3 text-indigo-400" /> Keyword Insights
                      </h5>

                      {/* Strong Keywords */}
                      {atsSkillGapResult.strongKeywords.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-[8px] uppercase font-black text-emerald-400 tracking-wider flex items-center gap-1">
                            <Check className="w-2.5 h-2.5" /> Strong Keywords
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {atsSkillGapResult.strongKeywords.map((kw, i) => (
                              <span
                                key={i}
                                title={kw.suggestion}
                                className="text-[8px] px-2 py-0.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 text-emerald-400 font-semibold cursor-help"
                              >
                                {kw.keyword}{kw.frequency ? ` ×${kw.frequency}` : ''}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Missing Keywords */}
                      {atsSkillGapResult.missingKeywords.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-[8px] uppercase font-black text-rose-400 tracking-wider flex items-center gap-1">
                            <X className="w-2.5 h-2.5" /> Missing Keywords
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {atsSkillGapResult.missingKeywords.map((kw, i) => (
                              <button
                                key={i}
                                type="button"
                                onClick={() => handleAddSkillFromGap(kw.keyword, 'technical')}
                                title={kw.suggestion}
                                aria-label={`Add missing keyword: ${kw.keyword}`}
                                className="text-[8px] px-2 py-0.5 rounded-full border border-rose-500/20 bg-rose-500/8 text-rose-400 font-semibold cursor-pointer hover:border-rose-500/50 hover:bg-rose-500/20 transition-all flex items-center gap-0.5 focus:ring-1 focus:ring-rose-500 focus-visible:outline-none"
                              >
                                {kw.keyword} <Plus className="w-2 h-2" />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Overused Keywords */}
                      {atsSkillGapResult.overusedKeywords.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="text-[8px] uppercase font-black text-amber-400 tracking-wider flex items-center gap-1">
                            <AlertCircle className="w-2.5 h-2.5" /> Overused Keywords
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {atsSkillGapResult.overusedKeywords.map((kw, i) => (
                              <span
                                key={i}
                                title={kw.suggestion}
                                className="text-[8px] px-2 py-0.5 rounded-full border border-amber-500/20 bg-amber-500/8 text-amber-400 font-semibold cursor-help"
                              >
                                {kw.keyword}{kw.frequency ? ` ×${kw.frequency}` : ''}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Weak Areas */}
                  {atsSkillGapResult.weakAreas.length > 0 && (
                    <div className="p-4 bg-slate-900/20 border border-slate-900 rounded-2xl space-y-3">
                      <h5 className="text-[9px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-1.5">
                        <AlertCircle className="w-3 h-3 text-rose-400" /> Weak Areas
                      </h5>
                      <div className="space-y-2">
                        {atsSkillGapResult.weakAreas.map((area, i) => (
                          <div key={i} className="p-3 bg-slate-950/40 border border-slate-800/60 rounded-xl space-y-1.5">
                            <p className="text-[10px] font-bold text-slate-200">{area.area}</p>
                            <p className="text-[9px] text-slate-400 font-light leading-relaxed">{area.reason}</p>
                            <div className="flex items-start gap-1.5 pt-0.5">
                              <span className="text-emerald-400 text-[9px] font-black flex-shrink-0 mt-0.5">→</span>
                              <p className="text-[9px] text-emerald-400 leading-relaxed font-light">{area.actionItem}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Items */}
                  {atsSkillGapResult.actionItems.length > 0 && (
                    <div className="p-4 bg-gradient-to-br from-indigo-950/20 to-slate-900/20 border border-slate-900 rounded-2xl space-y-3">
                      <h5 className="text-[9px] uppercase font-black tracking-widest text-indigo-400 flex items-center gap-1.5">
                        <Sparkles className="w-3 h-3" /> Recommended Action Items
                      </h5>
                      <ol className="space-y-2" aria-label="Recommended action items">
                        {atsSkillGapResult.actionItems.map((item, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className="w-5 h-5 flex-shrink-0 bg-indigo-500/15 border border-indigo-500/25 rounded-full text-[8px] font-black text-indigo-400 flex items-center justify-center">
                              {i + 1}
                            </span>
                            <p className="text-[9.5px] text-slate-300 leading-relaxed font-light pt-0.5">{item}</p>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                </div>
              )}
            </div>
          );
        })()}

        {/* ====================================================================
           TAB: TAILOR
           ==================================================================== */}
        {activeTab === 'tailor' && (
          <div className="animate-fade-in duration-200">
            <TailorPanel onSaveTailoredVersion={onSaveTailoredVersion} />
          </div>
        )}

        {/* ====================================================================
           TAB: COVER LETTER
           ==================================================================== */}
        {activeTab === 'coverletter' && (
          <div className="space-y-5 animate-fade-in duration-200 text-slate-300">
            {/* Main Config Card */}
            <div className="space-y-4 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl">
              <div className="flex items-center gap-1.5 border-b border-slate-800/80 pb-2">
                <FileText className="w-4 h-4 text-indigo-400" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                  Cover Letter Assistant
                </h4>
              </div>

              {/* Job Details Row */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Job Title</label>
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Senior Developer"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-655 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-light"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Company Name</label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Acme Corp"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-655 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-light"
                  />
                </div>
              </div>

              {/* Hiring Manager Row */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Hiring Manager Name</label>
                  <input
                    type="text"
                    value={hiringManagerName}
                    onChange={(e) => setHiringManagerName(e.target.value)}
                    placeholder="e.g. Jane Doe"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-655 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-light"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Hiring Manager Title</label>
                  <input
                    type="text"
                    value={hiringManagerTitle}
                    onChange={(e) => setHiringManagerTitle(e.target.value)}
                    placeholder="e.g. Recruiter Lead"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-655 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-light"
                  />
                </div>
              </div>

              {/* Personalization text area */}
              <div className="space-y-1">
                <label className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Company Personalization (Optional)</label>
                <textarea
                  value={companyPersonalization}
                  onChange={(e) => setCompanyPersonalization(e.target.value)}
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-600 focus:ring-1 focus:ring-indigo-500 focus:outline-none leading-relaxed font-light"
                  placeholder="What excites you about this company? e.g. I follow your open-source libraries..."
                />
              </div>

              {/* JD Paste box */}
              <div className="space-y-1">
                <label className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Job Description Context</label>
                <textarea
                  value={coverLetterJobDescription}
                  onChange={(e) => setCoverLetterJobDescription(e.target.value)}
                  rows={3}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-600 focus:ring-1 focus:ring-indigo-500 focus:outline-none leading-relaxed font-light"
                  placeholder="Paste details of the role description here for better personalization..."
                />
              </div>

              {/* Style Selector */}
              <div className="space-y-2">
                <label className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Writing Style</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['professional', 'storytelling', 'executive', 'internship', 'creative', 'concise'] as const).map((st) => {
                    const icons: Record<string, string> = {
                      professional: '🏢',
                      storytelling: '📖',
                      executive: '👔',
                      internship: '🎓',
                      creative: '✏️',
                      concise: '⚡'
                    };
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setCoverLetterStyle(st)}
                        className={`text-[10px] font-bold py-1.5 px-2 rounded-xl border transition-all text-center select-none cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                          coverLetterStyle === st
                            ? 'bg-indigo-600 border-indigo-500 text-white font-extrabold shadow-sm'
                            : 'bg-slate-950 border-slate-800 hover:bg-slate-900 text-slate-400'
                        }`}
                      >
                        <span className="text-xs">{icons[st]}</span>
                        <span className="capitalize text-[8px]">{st}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tone Selector */}
              <div className="space-y-1.5">
                <label className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Tone of Voice</label>
                <div className="flex flex-wrap gap-1.5">
                  {(['formal', 'confident', 'enthusiastic', 'humble', 'technical'] as const).map((tn) => (
                    <button
                      key={tn}
                      type="button"
                      onClick={() => setCoverLetterTone(tn)}
                      className={`text-[9px] font-bold px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                        coverLetterTone === tn
                          ? 'bg-indigo-600/10 border-indigo-500/50 text-indigo-400 font-black'
                          : 'bg-slate-950 border-slate-850 hover:bg-slate-900 text-slate-400'
                      }`}
                    >
                      <span className="capitalize">{tn}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Word Count presets */}
              <div className="space-y-1.5">
                <label className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Target Word Count: <span className="text-white font-bold">{wordCount}w</span></label>
                <div className="flex gap-1.5">
                  {([150, 250, 350, 450] as const).map((len) => (
                    <button
                      key={len}
                      type="button"
                      onClick={() => setWordCount(len)}
                      className={`flex-1 text-[9px] font-bold py-1 rounded-lg border transition-all cursor-pointer text-center ${
                        wordCount === len
                          ? 'bg-indigo-600/10 border-indigo-500/50 text-indigo-400 font-black'
                          : 'bg-slate-950 border-slate-850 hover:bg-slate-900 text-slate-500'
                      }`}
                    >
                      {len === 150 ? 'Short' : len === 250 ? 'Medium' : len === 350 ? 'Long' : 'Detailed'} ({len}w)
                    </button>
                  ))}
                </div>
              </div>

              {/* Generate Button */}
              <button
                type="button"
                onClick={handleGenerateCoverLetter}
                disabled={isCoverLetterLoading}
                className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl disabled:opacity-40 transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
              >
                {isCoverLetterLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Draft Custom Cover Letter
              </button>
            </div>

            {coverLetterError && (
              <p className="text-rose-400 text-[10px] font-medium flex items-center gap-1 p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl">
                <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" /> {coverLetterError}
              </p>
            )}

            {/* Generated Cover Letter Preview & Editor */}
            {generatedCoverLetter && (
              <div className="space-y-4 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl animate-fade-in">
                <div className="flex justify-between items-center border-b border-slate-850 pb-2">
                  <div className="flex flex-col">
                    <span className="text-[9px] uppercase font-black tracking-widest text-indigo-400">Generated Letter Preview</span>
                    <span className="text-[8px] text-slate-500 font-bold uppercase mt-0.5">
                      {generatedCoverLetter.split(/\s+/).filter(Boolean).length} Words | {coverLetterStyle} ({coverLetterTone})
                    </span>
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(generatedCoverLetter);
                        toast.success('Copied cover letter to clipboard!');
                      }}
                      title="Copy text"
                      className="p-1.5 bg-slate-950 border border-slate-850 hover:bg-slate-900 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleExportPDF}
                      title="Export PDF"
                      className="p-1.5 bg-slate-950 border border-slate-850 hover:bg-slate-900 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveCoverLetter}
                      title="Save to Dashboard"
                      className="p-1.5 bg-slate-950 border border-slate-850 hover:bg-slate-900 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Edit Area */}
                <textarea
                  value={generatedCoverLetter}
                  onChange={(e) => setGeneratedCoverLetter(e.target.value)}
                  rows={12}
                  className="w-full bg-slate-950 border border-slate-850 rounded-xl p-3.5 text-[10.5px] text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500/30 leading-relaxed whitespace-pre-wrap resize-y font-light shadow-inner"
                />

                {/* AI Improvement Tools */}
                <div className="pt-3 border-t border-slate-850 space-y-3">
                  <span className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Iterate with AI</span>
                  
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleImproveCoverLetter}
                      disabled={isCoverLetterLoading}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-[10px] font-bold text-white bg-slate-800 hover:bg-slate-700 rounded-xl border border-slate-700/50 disabled:opacity-40 transition-all cursor-pointer shadow-sm"
                    >
                      <Sparkles className="w-3 h-3 text-indigo-400" /> Auto-Improve
                    </button>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={rewriteInstruction}
                        onChange={(e) => setRewriteInstruction(e.target.value)}
                        placeholder="e.g. Make it more concise or add technical keywords..."
                        className="flex-grow bg-slate-950 border border-slate-850 rounded-xl px-3 py-1.5 text-[10.5px] text-white placeholder-slate-655 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-light"
                      />
                      <button
                        type="button"
                        onClick={handleRewriteCoverLetter}
                        disabled={isCoverLetterLoading || !rewriteInstruction.trim()}
                        className="px-3.5 py-1.5 text-[10px] font-bold text-white bg-indigo-650 hover:bg-indigo-600 rounded-xl disabled:opacity-40 transition-colors cursor-pointer shrink-0"
                      >
                        Rewrite
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ====================================================================
           TAB: RESUME REPAIR
           ==================================================================== */}
        {activeTab === 'repair' && (
          <div className="space-y-6 animate-fade-in duration-200">
            
            {/* AI Resume Repair Suite: Direct Rewrite & Repair Tool */}
            <div className="space-y-4 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                AI Direct Repair Tool
              </h4>
              <p className="text-[10px] text-slate-400 leading-relaxed font-light">
                Select any content block or bullet point from your resume, choose an AI action or tone, and rewrite it instantly.
              </p>

              <div className="space-y-3">
                {/* Select Section */}
                <div className="space-y-1">
                  <label className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Section to Repair</label>
                  <select
                    value={repairSection}
                    onChange={(e) => {
                      setRepairSection(e.target.value as any);
                      setSelectedExpIdx(0);
                      setSelectedBulletIdx(0);
                      setSelectedProjIdx(0);
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="summary">Professional Summary</option>
                    <option value="experience">Experience Bullet Point</option>
                    <option value="project">Project Description</option>
                  </select>
                </div>

                {/* Conditional dropdowns based on selected section */}
                {repairSection === 'experience' && workExperience.length > 0 && (
                  <div className="grid grid-cols-2 gap-2 animate-fade-in">
                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Experience Item</label>
                      <select
                        value={selectedExpIdx}
                        onChange={(e) => {
                          setSelectedExpIdx(parseInt(e.target.value));
                          setSelectedBulletIdx(0);
                        }}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        {workExperience.map((exp, idx) => (
                          <option key={idx} value={idx}>
                            {exp.company || `Experience #${idx + 1}`}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Bullet Point</label>
                      <select
                        value={selectedBulletIdx}
                        onChange={(e) => setSelectedBulletIdx(parseInt(e.target.value))}
                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      >
                        {extractBullets(workExperience[selectedExpIdx]?.description || '').map((bullet, idx) => (
                          <option key={idx} value={idx}>
                            Bullet #{idx + 1}: {bullet.substring(0, 25)}...
                          </option>
                        ))}
                        {extractBullets(workExperience[selectedExpIdx]?.description || '').length === 0 && (
                          <option value={0}>No bullets found</option>
                        )}
                      </select>
                    </div>
                  </div>
                )}

                {repairSection === 'experience' && workExperience.length === 0 && (
                  <p className="text-[10px] text-rose-400 italic">Please add a Work Experience item first.</p>
                )}

                {repairSection === 'project' && projects.length > 0 && (
                  <div className="space-y-1 animate-fade-in">
                    <label className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Project Item</label>
                    <select
                      value={selectedProjIdx}
                      onChange={(e) => setSelectedProjIdx(parseInt(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    >
                      {projects.map((proj, idx) => (
                        <option key={idx} value={idx}>
                          {proj.projectName || `Project #${idx + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {repairSection === 'project' && projects.length === 0 && (
                  <p className="text-[10px] text-rose-400 italic">Please add a Project item first.</p>
                )}

                {/* Tone / Action dropdown */}
                <div className="space-y-1">
                  <label className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">AI Strategy / Tone</label>
                  <select
                    value={repairTone}
                    onChange={(e) => setRepairTone(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="improve">Improve with AI</option>
                    <option value="rewrite">Rewrite with AI</option>
                    <option value="expand">Expand content</option>
                    <option value="shorten">Shorten content</option>
                    <option value="professional">Professional tone</option>
                    <option value="executive">Executive tone</option>
                    <option value="technical">Technical tone</option>
                  </select>
                </div>

                {/* Original Text display */}
                <div className="p-3 bg-slate-950 border border-slate-850 rounded-xl">
                  <span className="text-[8px] font-black text-slate-500 uppercase">Original Content:</span>
                  <p className="text-[10px] text-slate-400 mt-1 leading-relaxed font-light italic whitespace-pre-wrap">
                    {repairOriginal ? `"${repairOriginal}"` : '(No content found in this section)'}
                  </p>
                </div>

                {/* Action trigger button */}
                <button
                  type="button"
                  onClick={handleGenerateRepair}
                  disabled={isRepairLoading || !repairOriginal.trim()}
                  className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl disabled:opacity-40 transition-all cursor-pointer shadow-md"
                >
                  {isRepairLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  Run AI Repair
                </button>
              </div>

              {repairError && (
                <p className="text-rose-400 text-[10px] font-medium flex items-center gap-1 mt-2">
                  <AlertCircle className="w-3.5 h-3.5" /> {repairError}
                </p>
              )}

              {/* Editable suggestion text area and Accept/Reject buttons */}
              {repairSuggestion !== '' && (
                <div className="mt-4 pt-4 border-t border-slate-800 space-y-3 animate-fade-in">
                  <label className="text-[9px] uppercase font-black tracking-widest text-indigo-400 block">AI Suggestion (Editable)</label>
                  <textarea
                    value={repairSuggestion}
                    onChange={(e) => setRepairSuggestion(e.target.value)}
                    rows={4}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500 leading-relaxed font-light resize-y"
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleAcceptRepair}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-all cursor-pointer shadow-sm"
                    >
                      <Check className="w-3.5 h-3.5" /> Accept & Apply
                    </button>
                    <button
                      type="button"
                      onClick={handleRejectRepair}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-xl transition-all cursor-pointer border border-slate-700/50"
                    >
                      <X className="w-3.5 h-3.5" /> Reject Suggestion
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* AI Resume Quality Audit Section */}
            <div className="space-y-4 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-indigo-400" />
                AI Quality Audit
              </h4>
              <p className="text-[10px] text-slate-400 leading-relaxed font-light">
                Analyze your current resume sections for formatting issues, grammatical mistakes, ATS keyword gaps, and missing achievements.
              </p>
              
              {!auditResult ? (
                <button
                  type="button"
                  onClick={handleRunAudit}
                  disabled={isAuditLoading}
                  className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-slate-300 bg-slate-900/60 border border-slate-800 hover:bg-slate-800 rounded-xl disabled:opacity-50 transition-all cursor-pointer animate-fade-in"
                >
                  {isAuditLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  Run Quality Audit
                </button>
              ) : (
                <div className="space-y-3.5 pt-1 animate-fade-in">
                  <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                    <span className="text-[9px] uppercase font-black tracking-widest text-indigo-400">Audit Results:</span>
                    <button
                      type="button"
                      onClick={() => setAuditResult(null)}
                      className="text-slate-500 hover:text-white transition-colors"
                      title="Clear Audit"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Grammar Issues Card */}
                  <div className="p-2.5 bg-slate-950 border border-slate-850 rounded-xl space-y-1.5">
                    <span className="text-[8px] font-black text-rose-400 uppercase tracking-wider flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> Grammar & Spelling Issues
                    </span>
                    {auditResult.grammarIssues.length > 0 ? (
                      <ul className="list-disc pl-3.5 text-[9px] text-slate-400 space-y-1 font-light">
                        {auditResult.grammarIssues.map((issue, idx) => (
                          <li key={idx} className="leading-relaxed">{issue}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[9px] text-emerald-400 italic font-light pl-1">No visible grammar/spelling errors detected.</p>
                    )}
                  </div>

                  {/* Weak Bullet Points Card */}
                  <div className="p-2.5 bg-slate-950 border border-slate-850 rounded-xl space-y-1.5">
                    <span className="text-[8px] font-black text-amber-400 uppercase tracking-wider flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> Weak Bullet Points
                    </span>
                    {auditResult.weakBullets.length > 0 ? (
                      <ul className="list-disc pl-3.5 text-[9px] text-slate-400 space-y-1 font-light">
                        {auditResult.weakBullets.map((issue, idx) => (
                          <li key={idx} className="leading-relaxed">{issue}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[9px] text-emerald-400 italic font-light pl-1">All bullets look strong and action-oriented.</p>
                    )}
                  </div>

                  {/* Missing Achievements Card */}
                  <div className="p-2.5 bg-slate-950 border border-slate-850 rounded-xl space-y-1.5">
                    <span className="text-[8px] font-black text-sky-400 uppercase tracking-wider flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Missing Achievements / Metrics
                    </span>
                    {auditResult.missingAchievements.length > 0 ? (
                      <ul className="list-disc pl-3.5 text-[9px] text-slate-400 space-y-1 font-light">
                        {auditResult.missingAchievements.map((issue, idx) => (
                          <li key={idx} className="leading-relaxed">{issue}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[9px] text-emerald-400 italic font-light pl-1">Achievements are well-quantified.</p>
                    )}
                  </div>

                  {/* Missing Skills Card */}
                  <div className="p-2.5 bg-slate-950 border border-slate-850 rounded-xl space-y-1.5">
                    <span className="text-[8px] font-black text-purple-400 uppercase tracking-wider flex items-center gap-1">
                      <Brain className="w-3 h-3" /> Suggested / Missing Skills
                    </span>
                    {auditResult.missingSkills.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {auditResult.missingSkills.map((sk, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => addSkillToResume('technical', sk)}
                            className="group flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full bg-slate-900 border border-slate-850 text-slate-300 hover:border-indigo-500/50 hover:text-indigo-400 transition-colors"
                          >
                            {sk}
                            <Plus className="w-2.5 h-2.5 text-slate-500 group-hover:text-indigo-400" />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[9px] text-emerald-400 italic font-light pl-1">Your skills section covers the targets nicely.</p>
                    )}
                  </div>

                  {/* ATS Issues Card */}
                  <div className="p-2.5 bg-slate-950 border border-slate-850 rounded-xl space-y-1.5">
                    <span className="text-[8px] font-black text-rose-400/90 uppercase tracking-wider flex items-center gap-1">
                      <ShieldAlert className="w-3 h-3" /> ATS Checklist Issues
                    </span>
                    {auditResult.atsIssues.length > 0 ? (
                      <ul className="list-disc pl-3.5 text-[9px] text-slate-400 space-y-1 font-light">
                        {auditResult.atsIssues.map((issue, idx) => (
                          <li key={idx} className="leading-relaxed">{issue}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[9px] text-emerald-400 italic font-light pl-1">No ATS structure issues detected.</p>
                    )}
                  </div>

                </div>
              )}
            </div>

            {/* PRESERVED: Original Import Metadata Quality Audit & Repair Checklist */}
            {hasImportMetadata && importMetadata && (
              <>
                {/* ATS Score & KPI Highlights */}
                <div className="p-4 bg-slate-900/30 border border-slate-900 rounded-2xl flex items-center gap-4">
                  <div className="relative flex items-center justify-center w-14 h-14 rounded-full bg-slate-950 border-2 border-indigo-500 shadow-md">
                    <span className="text-sm font-bold text-white">{importMetadata.recommendations?.atsScore || 70}%</span>
                  </div>
                  <div className="space-y-0.5">
                    <h4 className="text-xs font-bold text-slate-200">AI Estimated ATS Rating (Imported Copy)</h4>
                    <p className="text-[9px] text-slate-500 leading-relaxed font-light">
                      Calculated based on extracted resume parameters, core keyword alignment, and parsed section densities from the imported resume.
                    </p>
                  </div>
                </div>

                {/* AI Recommendations */}
                <div className="space-y-3 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    Import Recommendations
                  </h4>
                  
                  {importMetadata.recommendations?.missingKeywords?.length > 0 && (
                    <div className="space-y-1">
                      <h5 className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Missing Keywords</h5>
                      <div className="flex flex-wrap gap-1.5 pt-0.5 animate-fade-in">
                        {importMetadata.recommendations.missingKeywords.map((kw: string, i: number) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              const currentSkills = getValues('skills.technicalSkills') || [];
                              if (!currentSkills.includes(kw)) {
                                setValue('skills.technicalSkills', [...currentSkills, kw]);
                                toast.success(`Added '${kw}' to skills!`);
                              } else {
                                toast.info(`'${kw}' already added.`);
                              }
                            }}
                            className="group flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 hover:border-indigo-500/50 hover:bg-indigo-500/20 transition-all font-semibold cursor-pointer animate-fade-in"
                          >
                            {kw}
                            <Plus className="w-2.5 h-2.5 text-indigo-500 group-hover:text-indigo-400" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {importMetadata.recommendations?.skillGaps?.length > 0 && (
                    <div className="space-y-1 pt-1.5 animate-fade-in">
                      <h5 className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Detected Skill Gaps</h5>
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {importMetadata.recommendations.skillGaps.map((gap: string, i: number) => (
                          <span key={i} className="text-[9px] px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 font-semibold">
                            {gap}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {importMetadata.recommendations?.industryRecommendations?.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-900/60">
                      <h5 className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Industry Advice</h5>
                      <ul className="list-disc pl-4 text-[9px] text-slate-300 leading-relaxed space-y-1 font-light">
                        {importMetadata.recommendations.industryRecommendations.map((rec: string, i: number) => (
                          <li key={i}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Quality Audit & Repair Checklist */}
                <div className="space-y-3 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-rose-400" />
                    Import Quality Repair Report
                  </h4>
                  <p className="text-[10px] text-slate-400 leading-relaxed font-light">
                    Checklist of formatting anomalies, spelling/grammar slips, or content structure flaws detected in your uploaded copy.
                  </p>

                  <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                    {importMetadata.audit?.formattingIssues?.length > 0 && (
                      <div className="p-2.5 bg-slate-950 border border-slate-850 rounded-xl space-y-1">
                        <span className="text-[8px] font-black text-rose-400 uppercase tracking-wider">Formatting Issues</span>
                        <ul className="list-disc pl-3.5 text-[9px] text-slate-400 space-y-0.5 font-light">
                          {importMetadata.audit.formattingIssues.map((item: string, i: number) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {importMetadata.audit?.missingInfo?.length > 0 && (
                      <div className="p-2.5 bg-slate-950 border border-slate-850 rounded-xl space-y-1">
                        <span className="text-[8px] font-black text-rose-400 uppercase tracking-wider">Missing Information</span>
                        <ul className="list-disc pl-3.5 text-[9px] text-slate-400 space-y-0.5 font-light">
                          {importMetadata.audit.missingInfo.map((item: string, i: number) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {importMetadata.audit?.weakBullets?.length > 0 && (
                      <div className="p-2.5 bg-slate-950 border border-slate-850 rounded-xl space-y-1">
                        <span className="text-[8px] font-black text-rose-400 uppercase tracking-wider">Weak Bullet Points</span>
                        <ul className="list-disc pl-3.5 text-[9px] text-slate-400 space-y-0.5 font-light">
                          {importMetadata.audit.weakBullets.map((item: string, i: number) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {importMetadata.audit?.grammarIssues?.length > 0 && (
                      <div className="p-2.5 bg-slate-950 border border-slate-850 rounded-xl space-y-1">
                        <span className="text-[8px] font-black text-rose-400 uppercase tracking-wider">Grammar & Spelling</span>
                        <ul className="list-disc pl-3.5 text-[9px] text-slate-400 space-y-0.5 font-light">
                          {importMetadata.audit.grammarIssues.map((item: string, i: number) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {importMetadata.audit?.repetitiveContent?.length > 0 && (
                      <div className="p-2.5 bg-slate-950 border border-slate-850 rounded-xl space-y-1">
                        <span className="text-[8px] font-black text-rose-400 uppercase tracking-wider">Repetitive Wording</span>
                        <ul className="list-disc pl-3.5 text-[9px] text-slate-400 space-y-0.5 font-light">
                          {importMetadata.audit.repetitiveContent.map((item: string, i: number) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

                {/* Version Comparison View */}
                <div className="space-y-3 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl">
                  <div className="flex justify-between items-center border-b border-slate-850 pb-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Version Comparison
                    </h4>
                    <select
                      value={compareSection}
                      onChange={(e) => setCompareSection(e.target.value as any)}
                      className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-[10px] text-slate-300 focus:outline-none"
                    >
                      <option value="summary">Summary</option>
                      <option value="experience">Experience</option>
                      <option value="skills">Skills</option>
                    </select>
                  </div>

                  {/* Compare Summary */}
                  {compareSection === 'summary' && (
                    <div className="space-y-2.5 animate-fade-in">
                      <div className="p-3 bg-slate-950 border border-slate-850 rounded-xl space-y-1">
                        <span className="text-[8px] font-black text-rose-400/80 uppercase">Original Summary:</span>
                        <p className="text-[10px] text-slate-500 leading-relaxed font-light italic">
                          &quot;{importMetadata.originalData?.personalInfo?.summary || 'No summary listed'}&quot;
                        </p>
                      </div>
                      <div className="p-3 bg-slate-950 border border-slate-850 rounded-xl space-y-1">
                        <span className="text-[8px] font-black text-emerald-400 uppercase">Current Summary:</span>
                        <p className="text-[10px] text-slate-200 leading-relaxed font-light">
                          &quot;{watch('personalInfo.summary') || 'No summary listed'}&quot;
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Compare Experience */}
                  {compareSection === 'experience' && (
                    <div className="space-y-3.5 max-h-[350px] overflow-y-auto pr-1 animate-fade-in">
                      {(importMetadata.originalData?.workExperience || []).map((origExp: any, idx: number) => {
                        const currentExp = watch(`workExperience.${idx}` as any) as any;
                        const cleanOrigDesc = (origExp.description || '').replace(/<[^>]*>/g, '').trim();
                        const cleanCurrDesc = (currentExp?.description || '').replace(/<[^>]*>/g, '').trim();
                        const isModified = cleanOrigDesc !== cleanCurrDesc;

                        return (
                          <div key={idx} className="space-y-2 border-b border-slate-900 pb-3 last:border-b-0">
                            <div className="flex justify-between items-center text-[9px] font-extrabold tracking-wide uppercase">
                              <span className="text-slate-400">{origExp.company} — {origExp.position}</span>
                              {isModified ? (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">Modified</span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-850 text-slate-500">Same</span>
                              )}
                            </div>
                            <div className="grid grid-cols-1 gap-2">
                              <div className="p-2.5 bg-slate-950 border border-slate-850 rounded-xl">
                                <span className="text-[8px] font-bold text-slate-500">Original:</span>
                                <div className="text-[9px] text-slate-500 leading-relaxed font-light mt-1 whitespace-pre-wrap italic">
                                  {cleanOrigDesc}
                                </div>
                              </div>
                              <div className="p-2.5 bg-slate-950 border border-slate-850 rounded-xl">
                                <span className="text-[8px] font-bold text-slate-300">Current:</span>
                                <div className="text-[9px] text-slate-300 leading-relaxed font-light mt-1 whitespace-pre-wrap">
                                  {cleanCurrDesc}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Compare Skills */}
                  {compareSection === 'skills' && (
                    <div className="space-y-3 animate-fade-in">
                      <div className="p-3 bg-slate-950 border border-slate-850 rounded-xl space-y-2">
                        <span className="text-[8px] font-black text-rose-400/80 uppercase">Original Skills:</span>
                        <div className="text-[9px] text-slate-500 font-light flex flex-wrap gap-1">
                          {[(importMetadata.originalData?.skills?.technicalSkills || []), (importMetadata.originalData?.skills?.softSkills || [])].flat().map((s, i) => (
                            <span key={i} className="px-1.5 py-0.5 bg-slate-900 border border-slate-850 rounded-full">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="p-3 bg-slate-950 border border-slate-850 rounded-xl space-y-2">
                        <span className="text-[8px] font-black text-emerald-400 uppercase">Current Skills:</span>
                        <div className="text-[9px] text-slate-300 font-light flex flex-wrap gap-1">
                          {[(watch('skills.technicalSkills') || []), (watch('skills.softSkills') || [])].flat().map((s, i) => (
                            <span key={i} className="px-1.5 py-0.5 bg-slate-900 border border-slate-850 rounded-full">
                              {s}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

          </div>
        )}

        {/* ====================================================================
           TAB: PREMIUM EXPERIENCE BULLET REWRITER
           ==================================================================== */}
        {activeTab === 'rewriter' && (
          <div className="space-y-6 animate-fade-in duration-200">
            {workExperience.length === 0 ? (
              <div className="bg-slate-950/40 border border-dashed border-slate-800/80 rounded-2xl p-8 text-center flex flex-col items-center gap-3 relative overflow-hidden group hover:border-indigo-500/30 transition-all duration-300 animate-fade-in">
                <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 group-hover:scale-105 group-hover:bg-indigo-500/20 transition-all duration-300 mb-1">
                  <Briefcase className="w-5 h-5 text-indigo-400" />
                </div>
                <div className="space-y-1 relative z-10">
                  <h4 className="text-sm font-bold text-slate-200">No Experiences Found</h4>
                  <p className="text-xxs text-slate-400 max-w-sm leading-relaxed font-light">
                    Add experience entries to unlock AI bullet improvements.
                  </p>
                </div>
              </div>
            ) : (() => {
              const exp = workExperience[selectedRewriteExpIdx];
              const bullets = exp ? extractBullets(exp.description || '') : [];
              const hasBullets = bullets.length > 0;
              const selectedBulletText = hasBullets ? bullets[selectedRewriteBulletIdx] || '' : '';

              return (
                <div className="space-y-6">
                  {/* Selector Header Panel */}
                  <div className="space-y-4 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
                      Premium Bullet Rewriter
                    </h4>
                    <p className="text-[10px] text-slate-400 leading-relaxed font-light font-sans">
                      Select an experience item and choose the bullet point you wish to optimize with professional resume criteria.
                    </p>

                    <div className="grid grid-cols-2 gap-3">
                      {/* Experience Item Select */}
                      <div className="space-y-1">
                        <label htmlFor="exp-select" className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Experience Item</label>
                        <select
                          id="exp-select"
                          aria-label="Select Work Experience Item"
                          value={selectedRewriteExpIdx}
                          onChange={(e) => {
                            setSelectedRewriteExpIdx(parseInt(e.target.value));
                            setSelectedRewriteBulletIdx(0);
                            setRewriteSuggestions(null);
                            setRewriteHistory([]);
                            setRewriteHistoryIdx(-1);
                            setBulletUndoStack([]);
                          }}
                          disabled={isRewriteLoading}
                          className="w-full bg-slate-955 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/50 focus-visible:outline-none rounded-xl px-3 py-2 text-xs text-white disabled:opacity-50"
                        >
                          {workExperience.map((item: any, idx: number) => (
                            <option key={idx} value={idx}>
                              {item.company ? `${item.position || 'Role'} at ${item.company}` : `Experience #${idx + 1}`}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Bullet Index Select */}
                      <div className="space-y-1">
                        <label htmlFor="bullet-select" className="text-[9px] uppercase font-black tracking-widest text-slate-500 block">Bullet Point</label>
                        <select
                          id="bullet-select"
                          aria-label="Select Bullet Point Index"
                          value={selectedRewriteBulletIdx}
                          onChange={(e) => {
                            setSelectedRewriteBulletIdx(parseInt(e.target.value));
                            setRewriteSuggestions(null);
                            setRewriteHistory([]);
                            setRewriteHistoryIdx(-1);
                            setBulletUndoStack([]);
                          }}
                          disabled={isRewriteLoading || !hasBullets}
                          className="w-full bg-slate-955 border border-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/50 focus-visible:outline-none rounded-xl px-3 py-2 text-xs text-white disabled:opacity-50"
                        >
                          {hasBullets ? (
                            bullets.map((bullet, idx) => (
                              <option key={idx} value={idx}>
                                Bullet #{idx + 1}: {bullet.replace(/<[^>]*>/g, '').substring(0, 25)}...
                              </option>
                            ))
                          ) : (
                            <option value={0}>No bullets available</option>
                          )}
                        </select>
                      </div>
                    </div>

                    {!hasBullets ? (
                      <div className="bg-slate-950/45 border border-dashed border-slate-850 p-6 rounded-xl text-center space-y-2">
                        <p className="text-[10px] text-amber-500 font-light italic">
                          No bullet points found. Add bullet points to start improving them with AI.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3 pt-1 border-t border-slate-900/40">
                        {/* Original Bullet Preview */}
                        <div className="p-3.5 bg-slate-950/80 border border-slate-900 rounded-xl space-y-1">
                          <span className="text-[8px] font-black text-slate-500 uppercase tracking-wide block">Original Text:</span>
                          <p className="text-[10.5px] text-slate-355 leading-relaxed font-light italic">
                            &quot;{selectedBulletText}&quot;
                          </p>
                        </div>

                        {/* Action buttons - Hidden on mobile, shown on desktop */}
                        <div className="hidden md:flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleRewriteBullet(false)}
                            disabled={isRewriteLoading}
                            aria-label="Improve Bullet with AI"
                            aria-busy={isRewriteLoading}
                            className="flex-grow flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-indigo-650 hover:bg-indigo-600 rounded-xl disabled:opacity-50 transition-all cursor-pointer shadow-lg shadow-indigo-600/10 focus:ring-2 focus:ring-indigo-500 focus-visible:outline-none"
                          >
                            {isRewriteLoading ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                Generating AI Suggestions...
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3.5 h-3.5" />
                                Improve Bullet
                              </>
                            )}
                          </button>

                          {bulletUndoStack.length > 0 && (
                            <button
                              type="button"
                              onClick={handleUndoRewrite}
                              disabled={isRewriteLoading}
                              aria-label="Undo last applied bullet change"
                              className="px-4 py-2.5 text-xs font-bold text-slate-300 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded-xl disabled:opacity-40 transition-all cursor-pointer flex items-center gap-1.5 shrink-0 focus:ring-2 focus:ring-indigo-500 focus-visible:outline-none"
                            >
                              <Undo className="w-3.5 h-3.5 text-slate-400" />
                              Undo Changes ({bulletUndoStack.length})
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Errors Block */}
                  {rewriteError && (
                    <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-450 rounded-xl text-xs flex items-center gap-2 animate-fade-in">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{rewriteError}</span>
                    </div>
                  )}

                  {/* SKELETON LOADERS - Shimmer animation to prevent layout shifts */}
                  {isRewriteLoading && (
                    <div className="space-y-4" aria-busy="true" aria-live="polite">
                      <span className="sr-only">Generating AI suggestions, please wait...</span>
                      {/* Score Board skeleton */}
                      <div className="h-16 w-full rounded-2xl shimmer-effect opacity-60" />
                      
                      {/* Suggestions list header skeleton */}
                      <div className="flex justify-between items-center px-1">
                        <div className="h-4 w-32 rounded shimmer-effect opacity-65" />
                        <div className="h-4 w-20 rounded shimmer-effect opacity-65" />
                      </div>

                      {/* 4 Cards skeleton */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[1, 2, 3, 4].map(idx => (
                          <div key={idx} className="bg-slate-900/10 border border-slate-900/80 rounded-2xl p-4.5 space-y-4 h-56 flex flex-col justify-between">
                            <div className="flex justify-between items-center">
                              <div className="h-4 w-24 rounded shimmer-effect opacity-70" />
                              <div className="h-4 w-12 rounded shimmer-effect opacity-70" />
                            </div>
                            <div className="h-20 w-full rounded-xl shimmer-effect opacity-50" />
                            <div className="h-3 w-full rounded shimmer-effect opacity-70" />
                            <div className="flex gap-2">
                              <div className="h-9 flex-grow rounded-lg shimmer-effect opacity-60" />
                              <div className="h-9 flex-grow rounded-lg shimmer-effect opacity-60" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* REWRITE SUGGESTIONS UI */}
                  {!isRewriteLoading && rewriteSuggestions && (
                    <div className="space-y-5 animate-fade-in">
                      
                      {/* Score board / Strength Visualization */}
                      {(() => {
                        const suggestions = [
                          { key: 'actionOriented', data: rewriteSuggestions.actionOriented },
                          { key: 'quantified', data: rewriteSuggestions.quantified },
                          { key: 'concise', data: rewriteSuggestions.concise },
                          { key: 'atsOptimized', data: rewriteSuggestions.atsOptimized }
                        ];
                        // Get highest score from suggestions, safely clamped
                        const maxScore = Math.max(...suggestions.map(s => clampScore(s.data.score)));
                        const clampedOriginal = clampScore(rewriteSuggestions.originalScore);
                        const scoreDiff = Math.max(0, maxScore - clampedOriginal);

                        return (
                          <div className="p-4 bg-slate-900/30 border border-slate-900 rounded-2xl flex items-center justify-between gap-4 relative overflow-hidden group">
                            <div className="absolute top-[-50px] right-[-50px] w-28 h-28 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
                            
                            <div className="flex items-center gap-4 flex-grow">
                              <div className="flex gap-1.5 items-center shrink-0">
                                <div className="text-center">
                                  <span className="text-[8px] font-bold text-slate-500 uppercase block leading-none">ORIGINAL</span>
                                  <span className="text-base font-black text-slate-400 font-mono mt-1 block">{clampedOriginal}</span>
                                </div>
                                <div className="text-slate-650 font-black text-xs">→</div>
                                <div className="text-center bg-indigo-650/15 border border-indigo-500/25 px-2.5 py-1 rounded-xl">
                                  <span className="text-[8px] font-bold text-indigo-400 uppercase block leading-none">IMPROVED</span>
                                  <span className="text-lg font-black text-indigo-300 font-mono mt-0.5 block">{maxScore}</span>
                                </div>
                              </div>

                              <div className="space-y-1 flex-grow">
                                <div className="flex justify-between items-center text-[9px] font-bold text-slate-400">
                                  <span>BULLET STRENGTH SCALE</span>
                                  <span className="text-emerald-450 font-extrabold">+{scoreDiff} Increase</span>
                                </div>
                                <div className="h-1.5 bg-slate-950 rounded-full overflow-hidden flex">
                                  <div 
                                    className="h-full bg-slate-800 transition-all duration-500" 
                                    style={{ width: `${clampedOriginal}%` }} 
                                  />
                                  <div 
                                    className="h-full bg-gradient-to-r from-indigo-500 to-emerald-450 transition-all duration-500" 
                                    style={{ width: `${scoreDiff}%` }} 
                                  />
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={handleApplyBestSuggestion}
                              aria-label="Apply best scored bullet suggestion"
                              className="px-3.5 py-2.5 text-[10px] font-bold text-white bg-emerald-600 hover:bg-emerald-555 rounded-xl transition-all cursor-pointer shadow-md shadow-emerald-600/10 shrink-0 uppercase tracking-wide select-none focus:ring-2 focus:ring-indigo-500 focus-visible:outline-none"
                            >
                              Apply Best Suggestion
                            </button>
                          </div>
                        );
                      })()}

                      {/* Header controls for Suggestions & History */}
                      <div className="flex justify-between items-center px-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[9.5px] uppercase font-black tracking-widest text-indigo-400">AI Variations (4)</span>
                          
                          {/* History navigators */}
                          {rewriteHistory.length > 1 && (
                            <div className="flex items-center gap-1.5 border border-slate-900 bg-slate-950/60 rounded-lg px-2 py-0.5 text-[8.5px]">
                              <button
                                type="button"
                                onClick={() => handleNavigateHistory('back')}
                                disabled={rewriteHistoryIdx <= 0}
                                aria-label="Previous Generation"
                                title="Previous Generation"
                                className="text-slate-500 hover:text-white disabled:opacity-30 cursor-pointer focus:ring-1 focus:ring-indigo-500 focus-visible:outline-none rounded"
                              >
                                ◀
                              </button>
                              <span className="font-mono text-slate-400 font-bold select-none">{rewriteHistoryIdx + 1}/{rewriteHistory.length}</span>
                              <button
                                type="button"
                                onClick={() => handleNavigateHistory('forward')}
                                disabled={rewriteHistoryIdx >= rewriteHistory.length - 1}
                                aria-label="Next Generation"
                                title="Next Generation"
                                className="text-slate-500 hover:text-white disabled:opacity-30 cursor-pointer focus:ring-1 focus:ring-indigo-500 focus-visible:outline-none rounded"
                              >
                                ▶
                              </button>
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={handleRegenerateSuggestions}
                          aria-label="Regenerate suggestions"
                          className="flex items-center gap-1 text-[9px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors uppercase tracking-widest cursor-pointer focus:ring-1 focus:ring-indigo-500 focus-visible:outline-none rounded"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-indigo-400" />
                          Regenerate Suggestions
                        </button>
                      </div>

                      {/* 4 Cards Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[
                          {
                            key: 'actionOriented',
                            label: 'Action Impact',
                            icon: '🚀',
                            data: rewriteSuggestions.actionOriented,
                            gradient: 'from-indigo-500/10 to-indigo-500/5',
                            borderGlow: 'hover:border-indigo-500/35 hover:shadow-indigo-500/5'
                          },
                          {
                            key: 'quantified',
                            label: 'Quantified Impact',
                            icon: '📊',
                            data: rewriteSuggestions.quantified,
                            gradient: 'from-purple-500/10 to-purple-500/5',
                            borderGlow: 'hover:border-purple-500/35 hover:shadow-purple-500/5'
                          },
                          {
                            key: 'concise',
                            label: 'Clear & Concise',
                            icon: '✨',
                            data: rewriteSuggestions.concise,
                            gradient: 'from-amber-500/10 to-amber-500/5',
                            borderGlow: 'hover:border-amber-500/35 hover:shadow-amber-500/5'
                          },
                          {
                            key: 'atsOptimized',
                            label: 'ATS Optimized',
                            icon: '🎯',
                            data: rewriteSuggestions.atsOptimized,
                            gradient: 'from-emerald-500/10 to-emerald-500/5',
                            borderGlow: 'hover:border-emerald-500/35 hover:shadow-emerald-500/5'
                          }
                        ].map((cardInfo) => {
                          const val = editedSuggestions[cardInfo.key as keyof typeof editedSuggestions] || cardInfo.data.text;
                          const wordCountNum = val.split(/\s+/).filter(Boolean).length;
                          const atsStrength = cardInfo.data.score;

                          // Confidence badge colors
                          const confidenceColor = 
                            cardInfo.data.confidence === 'high' ? 'bg-emerald-500/15 border-emerald-500/25 text-emerald-400' :
                            cardInfo.data.confidence === 'medium' ? 'bg-amber-500/15 border-amber-500/25 text-amber-400' :
                            'bg-slate-500/15 border-slate-500/25 text-slate-400';

                          return (
                            <div 
                              key={cardInfo.key} 
                              className={`bg-slate-950 border border-slate-900 rounded-2xl p-4.5 flex flex-col justify-between gap-3 bg-gradient-to-b ${cardInfo.gradient} ${cardInfo.borderGlow} transition-all duration-300 shadow-md group`}
                            >
                              <div className="flex justify-between items-center">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs">{cardInfo.icon}</span>
                                  <span className="text-[10px] font-bold text-slate-200 uppercase tracking-wide">{cardInfo.label}</span>
                                </div>
                                
                                <div className="flex gap-1.5 shrink-0">
                                  <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded border ${confidenceColor}`}>
                                    {cardInfo.data.confidence} Match
                                  </span>
                                  <span className="text-[8px] font-black uppercase px-2 py-0.5 rounded border border-indigo-500/25 bg-indigo-500/10 text-indigo-400 font-mono">
                                    Score: {clampScore(cardInfo.data.score)}
                                  </span>
                                </div>
                              </div>

                              {/* Editable suggestion text area */}
                              <textarea
                                value={val}
                                onChange={(e) => {
                                  setEditedSuggestions(prev => ({
                                    ...prev,
                                    [cardInfo.key]: e.target.value
                                  }));
                                }}
                                aria-label={`AI improved variation: ${cardInfo.label}`}
                                rows={3}
                                className="w-full max-h-32 bg-slate-955 border border-slate-850 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/40 rounded-xl p-3 text-[10px] text-slate-200 leading-relaxed font-light focus:outline-none resize-none shadow-inner overflow-y-auto"
                              />

                              {/* Explanatory text */}
                              <div className="text-[9px] text-slate-450 leading-relaxed font-light select-none italic font-sans flex items-start gap-1">
                                <span className="text-indigo-400 font-bold shrink-0">AI Tip:</span>
                                <span>{cardInfo.data.explanation}</span>
                              </div>

                              {/* Bottom card indicators and buttons */}
                              <div className="flex items-center justify-between border-t border-slate-900/60 pt-2 text-[9px] text-slate-500 select-none">
                                <div className="flex gap-2">
                                  <span>{wordCountNum} words</span>
                                  <span>•</span>
                                  <span className={clampScore(atsStrength) >= 85 ? 'text-emerald-450 font-semibold' : 'text-amber-500'}>
                                    {clampScore(atsStrength) >= 85 ? 'Strong ATS' : 'Standard ATS'}
                                  </span>
                                </div>

                                <div className="flex gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      navigator.clipboard.writeText(val);
                                      toast.success('Suggestion copied successfully.');
                                      console.log('bullet_rewrite_copied', { type: cardInfo.key });
                                    }}
                                    disabled={isRewriteLoading}
                                    aria-label={`Copy ${cardInfo.label} suggestion text`}
                                    className="p-2 bg-slate-900 border border-slate-855 hover:bg-slate-800 disabled:opacity-40 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer focus:ring-2 focus:ring-indigo-500 focus-visible:outline-none"
                                    title="Copy text"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleAcceptRewriteBullet(val)}
                                    disabled={isRewriteLoading}
                                    aria-label={`Accept and apply ${cardInfo.label} suggestion`}
                                    className="flex items-center justify-center gap-1.5 h-8 px-3 text-[9px] font-bold text-white bg-indigo-600 hover:bg-indigo-550 disabled:opacity-40 rounded-lg transition-colors cursor-pointer select-none focus:ring-2 focus:ring-indigo-500 focus-visible:outline-none"
                                  >
                                    <Check className="w-3 h-3 text-white" />
                                    Accept
                                  </button>
                                </div>
                              </div>

                            </div>
                          );
                        })}
                      </div>

                    </div>
                  )}

                  {/* Sticky Bottom Actions for Mobile Screens */}
                  {hasBullets && (
                    <div className="md:hidden sticky bottom-0 left-0 right-0 bg-slate-950/95 backdrop-blur-md border-t border-slate-900/80 p-3.5 flex gap-2 z-50 -mx-4 -mb-4 shadow-lg shadow-black/40">
                      {isRewriteLoading ? (
                        <button
                          type="button"
                          disabled
                          className="w-full flex items-center justify-center gap-2 h-11 text-xs font-bold text-white bg-slate-900 border border-slate-800 rounded-xl"
                        >
                          <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                          <span>Generating AI suggestions...</span>
                        </button>
                      ) : (
                        <>
                          {rewriteSuggestions ? (
                            <button
                              type="button"
                              onClick={handleApplyBestSuggestion}
                              className="flex-grow flex items-center justify-center gap-1.5 h-11 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl shadow-md focus:ring-2 focus:ring-indigo-500 focus-visible:outline-none"
                              aria-label="Apply Best Suggestion (Mobile)"
                            >
                              <Sparkles className="w-4 h-4" />
                              Apply Best Suggestion
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleRewriteBullet(false)}
                              className="flex-grow flex items-center justify-center gap-1.5 h-11 text-xs font-bold text-white bg-indigo-650 hover:bg-indigo-600 rounded-xl shadow-lg focus:ring-2 focus:ring-indigo-500 focus-visible:outline-none"
                              aria-label="Improve Bullet (Mobile)"
                            >
                              <Sparkles className="w-4 h-4" />
                              Improve Bullet
                            </button>
                          )}
                          
                          {bulletUndoStack.length > 0 && (
                            <button
                              type="button"
                              onClick={handleUndoRewrite}
                              className="px-4 h-11 text-xs font-bold text-slate-300 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded-xl flex items-center gap-1.5 shrink-0 focus:ring-2 focus:ring-indigo-500 focus-visible:outline-none"
                              aria-label="Undo last applied bullet change (Mobile)"
                            >
                              <Undo className="w-4 h-4 text-slate-400" />
                              Undo ({bulletUndoStack.length})
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* ====================================================================
           TAB: INTERVIEW PREPARATION
           ==================================================================== */}
        {activeTab === 'interview' && (
          <div className="space-y-6 animate-fade-in duration-200">
            <div className="space-y-3 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-indigo-400" />
                AI Interview Prep
              </h4>
              <p className="text-[10px] text-slate-400 leading-relaxed font-light">
                Generates tailored mock interview questions and structured model answers based on your resume and target job.
              </p>
              <div className="space-y-2">
                <textarea
                  value={interviewJobDescription}
                  onChange={(e) => setInterviewJobDescription(e.target.value)}
                  rows={3.5}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder-slate-600 focus:ring-1 focus:ring-indigo-500 focus:outline-none leading-relaxed"
                  placeholder="Paste target Job Description details here to get tailored questions..."
                />
                <button
                  type="button"
                  onClick={handleGenerateInterviewPrep}
                  disabled={isInterviewLoading || !interviewJobDescription.trim()}
                  className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl disabled:opacity-40 transition-all shadow-md shadow-indigo-600/10 cursor-pointer"
                >
                  {isInterviewLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Brain className="w-3.5 h-3.5" />
                  )}
                  Generate Interview Questions
                </button>
              </div>
              {interviewError && (
                <p className="text-rose-400 text-[10px] font-medium flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {interviewError}
                </p>
              )}
            </div>

            {interviewQuestions && (
              <div className="space-y-3.5 p-4 bg-slate-900/20 border border-slate-900 rounded-2xl animate-fade-in">
                <div className="flex justify-between items-center border-b border-slate-800 pb-2.5">
                  <span className="text-[9px] uppercase font-black tracking-widest text-indigo-400">Practice Q&A Cards:</span>
                  <button
                    type="button"
                    onClick={() => setInterviewQuestions(null)}
                    className="text-slate-500 hover:text-white transition-colors"
                    title="Clear Questions"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {interviewQuestions.length === 0 ? (
                  <p className="text-[10px] text-slate-400 italic font-light">
                    No questions generated. Please try again.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {interviewQuestions.map((q, idx) => {
                      const isExpanded = expandedQuestionIdx === idx;
                      const badgeColor =
                        q.type === 'technical'
                          ? 'bg-purple-500/10 border-purple-500/20 text-purple-400'
                          : q.type === 'situational'
                          ? 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                          : 'bg-sky-500/10 border-sky-500/20 text-sky-400';
                      
                      return (
                        <div
                          key={idx}
                          className="p-3 bg-slate-950 border border-slate-850 rounded-xl space-y-2 hover:border-indigo-500/30 transition-all"
                        >
                          <div className="flex flex-col gap-1">
                            <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full border w-fit ${badgeColor}`}>
                              {q.type}
                            </span>
                            <p className="text-xs font-bold text-white mt-1 leading-relaxed">
                              Q{idx + 1}: {q.question}
                            </p>
                          </div>
                          
                          <div className="pt-2 border-t border-slate-900 flex flex-col gap-2">
                            <button
                              type="button"
                              onClick={() => setExpandedQuestionIdx(isExpanded ? null : idx)}
                              className="w-full flex items-center justify-between text-[10px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors select-none cursor-pointer"
                            >
                              <span>{isExpanded ? 'Hide Talking Points' : 'Show Talking Points'}</span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
                              )}
                            </button>
                            
                            {isExpanded && (
                              <div className="p-3 bg-slate-900/40 border border-slate-900/60 rounded-lg text-[10px] text-slate-300 leading-relaxed font-light whitespace-pre-wrap animate-fade-in">
                                <strong className="text-indigo-300 font-bold block mb-1">Model Answer / Tip:</strong>
                                {q.answer}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="animate-fade-in duration-200">
            <CareerCoach />
          </div>
        )}
        {activeTab === 'gap-advisor' && (
          <div className="animate-fade-in duration-200">
            <CareerGapAdvisor />
          </div>
        )}

      </div>
    </div>
  );
}
