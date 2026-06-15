'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useFormContext } from 'react-hook-form';
import { ResumeValues } from '@/types/resume-schema';
import { useToast } from '@/components/ui/toast';
import {
  GAP_FRAMING_OPTIONS,
  type GapPeriod,
  type GapFramingOption,
  type GapDraftOutput,
  type CareerGapDetectionResult,
  type GapFramingResult,
} from '@/lib/gemini';
import {
  AlertTriangle,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Loader2,
  RefreshCw,
  Sparkles,
  ThumbsUp,
  X,
  ArrowRight,
  Calendar,
  Star,
  Zap,
  FileText,
  Link2,
  Briefcase,
  MessageSquare,
  BarChart3,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

type AdvisorStep = 'detecting' | 'results' | 'select-gap' | 'select-framing' | 'follow-up' | 'generating' | 'preview';

interface DraftVersion {
  id: string;
  timestamp: string;
  framingType: string;
  framingTitle: string;
  draft: GapDraftOutput;
}

interface CacheEntry {
  result: GapFramingResult;
  createdAt: number;
}

type DraftTab = 'summary' | 'experience' | 'linkedin' | 'interview' | 'coverletter' | 'ats';

// ─── Score Color Helper ───────────────────────────────────────────────────────

const scoreColor = (score: number) => {
  if (score >= 75) return 'text-emerald-400';
  if (score >= 50) return 'text-amber-400';
  return 'text-rose-400';
};

const scoreBg = (score: number) => {
  if (score >= 75) return 'bg-emerald-500/10 border-emerald-500/20';
  if (score >= 50) return 'bg-amber-500/10 border-amber-500/20';
  return 'bg-rose-500/10 border-rose-500/20';
};

const scoreBar = (score: number) => {
  if (score >= 75) return 'bg-emerald-500';
  if (score >= 50) return 'bg-amber-500';
  return 'bg-rose-500';
};

// ─── Shimmer Skeleton ─────────────────────────────────────────────────────────

const ShimmerLine = ({ w = 'full', h = '3' }: { w?: string; h?: string }) => (
  <div className={`w-${w} h-${h} rounded shimmer-effect`} />
);

// ─── Timeline Visualization ───────────────────────────────────────────────────

interface TimelineProps {
  entries: CareerGapDetectionResult['timelineEntries'];
  gaps: GapPeriod[];
  selectedGap?: GapPeriod | null;
  onGapClick?: (gap: GapPeriod) => void;
}

const TimelineVisualization: React.FC<TimelineProps> = ({ entries, gaps, selectedGap, onGapClick }) => {
  if (entries.length === 0) return null;

  const toM = (iso: string) => {
    const [y, m] = iso.split('-').map(Number);
    return y * 12 + (m || 1);
  };

  const now = new Date();
  const nowIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const allMs = [...entries.map(e => toM(e.startDate)), ...entries.map(e => toM(e.endDate)), toM(nowIso)];
  const minM = Math.min(...allMs);
  const maxM = Math.max(...allMs);
  const span = Math.max(maxM - minM, 1);

  const pct = (iso: string) => ((toM(iso) - minM) / span) * 100;

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmtIso = (iso: string) => {
    const [y, m] = iso.split('-');
    return `${monthNames[(parseInt(m) || 1) - 1]} ${y}`;
  };

  return (
    <div className="space-y-2 py-2" role="img" aria-label="Career timeline visualization">
      <div className="text-[9px] font-bold uppercase tracking-widest text-slate-500 mb-2">Career Timeline</div>
      <div className="relative h-12 rounded-xl overflow-hidden" style={{ background: 'rgba(15,23,42,0.5)' }}>
        {/* Experience bars */}
        {entries.filter(e => e.type === 'experience').map((e, i) => {
          const left = pct(e.startDate);
          const right = pct(e.endDate);
          const width = Math.max(right - left, 1);
          return (
            <div
              key={`exp-${i}`}
              className="absolute h-5 top-2 rounded-md bg-indigo-500/70 border border-indigo-400/30 flex items-center justify-center overflow-hidden group"
              style={{ left: `${left}%`, width: `${width}%`, minWidth: '6px' }}
              title={`${e.title} at ${e.organization}`}
            >
              <span className="text-[7px] font-bold text-white truncate px-1 hidden group-hover:block">{e.title}</span>
            </div>
          );
        })}
        {/* Education bars */}
        {entries.filter(e => e.type === 'education').map((e, i) => {
          const left = pct(e.startDate);
          const right = pct(e.endDate);
          const width = Math.max(right - left, 1);
          return (
            <div
              key={`edu-${i}`}
              className="absolute h-4 bottom-2 rounded-md bg-violet-500/50 border border-violet-400/30"
              style={{ left: `${left}%`, width: `${width}%`, minWidth: '6px' }}
              title={`${e.title} at ${e.organization}`}
            />
          );
        })}
        {/* Gap indicators */}
        {gaps.map((gap, i) => {
          const left = pct(gap.startDate);
          const right = pct(gap.endDate);
          const width = Math.max(right - left, 1);
          const isSelected = selectedGap?.startDate === gap.startDate;
          return (
            <button
              key={`gap-${i}`}
              type="button"
              onClick={() => onGapClick?.(gap)}
              className={`absolute h-full top-0 border-l-2 border-r-2 cursor-pointer transition-all ${
                isSelected
                  ? 'bg-amber-500/30 border-amber-400'
                  : 'bg-amber-500/10 border-amber-500/30 hover:bg-amber-500/20'
              }`}
              style={{ left: `${left}%`, width: `${width}%`, minWidth: '4px' }}
              title={`Gap: ${gap.label} (${gap.durationMonths} months)`}
              aria-label={`Gap period ${gap.label}`}
            />
          );
        })}
        {/* Now indicator */}
        <div
          className="absolute top-0 h-full w-0.5 bg-slate-400/40"
          style={{ left: `${pct(nowIso)}%` }}
          title="Today"
        />
      </div>
      {/* Labels */}
      <div className="flex justify-between text-[8px] text-slate-600">
        <span>{fmtIso(entries[0]?.startDate || nowIso)}</span>
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1"><span className="inline-block w-2 h-1.5 bg-indigo-500/70 rounded-sm" />Experience</span>
          <span className="flex items-center gap-1"><span className="inline-block w-2 h-1.5 bg-violet-500/50 rounded-sm" />Education</span>
          <span className="flex items-center gap-1"><span className="inline-block w-2 h-1.5 bg-amber-500/40 rounded-sm" />Gap</span>
        </div>
        <span>Now</span>
      </div>
    </div>
  );
};

// ─── Score Badge ──────────────────────────────────────────────────────────────

const ScoreBadge: React.FC<{ label: string; score: number; icon?: React.ReactNode }> = ({ label, score, icon }) => (
  <div className={`flex flex-col items-center p-2 rounded-xl border ${scoreBg(score)}`}>
    <div className="flex items-center gap-1 mb-1">
      {icon}
      <span className={`text-[8px] font-bold uppercase tracking-wide ${scoreColor(score)}`}>{label}</span>
    </div>
    <span className={`text-sm font-black ${scoreColor(score)}`}>{score}</span>
    <div className="w-full mt-1.5 h-1 bg-slate-800 rounded-full overflow-hidden">
      <div className={`h-full rounded-full transition-all duration-700 ${scoreBar(score)}`} style={{ width: `${score}%` }} />
    </div>
  </div>
);

// ─── Framing Card ─────────────────────────────────────────────────────────────

interface FramingCardProps {
  option: GapFramingOption;
  selected: boolean;
  onSelect: () => void;
  expanded: boolean;
  onToggleExpand: () => void;
}

const FramingCard: React.FC<FramingCardProps> = ({ option, selected, onSelect, expanded, onToggleExpand }) => (
  <div
    className={`rounded-xl border transition-all duration-200 overflow-hidden ${
      selected
        ? 'border-indigo-500/60 bg-indigo-500/8 shadow-md shadow-indigo-500/10'
        : 'border-slate-800 bg-slate-900/30 hover:border-slate-700'
    }`}
  >
    <button
      type="button"
      onClick={onSelect}
      className="w-full text-left p-3 flex items-start gap-2.5 cursor-pointer"
      aria-pressed={selected}
    >
      <span className="text-xl leading-none shrink-0 mt-0.5" role="img" aria-hidden>{option.icon}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-bold text-white">{option.title}</span>
          {selected && <span className="text-[8px] font-black text-indigo-400 bg-indigo-500/15 px-1.5 py-0.5 rounded-full">Selected</span>}
        </div>
        <p className="text-[9px] text-slate-400 leading-relaxed mt-0.5">{option.description}</p>
      </div>
      <button
        type="button"
        onClick={e => { e.stopPropagation(); onToggleExpand(); }}
        className="shrink-0 text-slate-500 hover:text-slate-300 transition-colors mt-0.5"
        aria-label={expanded ? 'Collapse details' : 'Expand details'}
        aria-expanded={expanded}
      >
        {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>
    </button>
    {expanded && (
      <div className="px-3 pb-3 animate-fade-in">
        <div className="pt-2 border-t border-slate-800/60 space-y-2">
          <p className="text-[8.5px] font-bold text-slate-500 uppercase tracking-wide">Why this works</p>
          <ul className="space-y-1">
            {option.advantages.map((adv, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="text-emerald-400 mt-0.5 shrink-0">✓</span>
                <span className="text-[9px] text-slate-300">{adv}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    )}
  </div>
);

// ─── Draft Tab ────────────────────────────────────────────────────────────────

const DRAFT_TABS: { id: DraftTab; label: string; icon: React.ReactNode }[] = [
  { id: 'summary', label: 'Summary', icon: <Star className="w-3 h-3" /> },
  { id: 'experience', label: 'Experience', icon: <Briefcase className="w-3 h-3" /> },
  { id: 'linkedin', label: 'LinkedIn', icon: <Link2 className="w-3 h-3" /> },
  { id: 'interview', label: 'Interview', icon: <MessageSquare className="w-3 h-3" /> },
  { id: 'coverletter', label: 'Cover Letter', icon: <FileText className="w-3 h-3" /> },
  { id: 'ats', label: 'ATS Short', icon: <Zap className="w-3 h-3" /> },
];

const getDraftText = (draft: GapDraftOutput, tab: DraftTab): string => {
  switch (tab) {
    case 'summary': return draft.professionalSummaryVersion;
    case 'experience': return draft.experienceEntryVersion;
    case 'linkedin': return draft.linkedinAboutVersion;
    case 'interview': return draft.interviewExplanationVersion;
    case 'coverletter': return draft.coverLetterVersion;
    case 'ats': return draft.shortAtsVersion;
  }
};

// ─── Main Component ───────────────────────────────────────────────────────────

export function CareerGapAdvisor() {
  const { watch, setValue } = useFormContext<ResumeValues>();
  const toast = useToast();

  // Form data
  const workExperience = watch('workExperience') || [];
  const education = watch('education') || [];

  // Step state
  const [step, setStep] = useState<AdvisorStep>('detecting');

  // Detection state
  const [detectionResult, setDetectionResult] = useState<CareerGapDetectionResult | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [detectError, setDetectError] = useState<string | null>(null);

  // Gap selection
  const [selectedGap, setSelectedGap] = useState<GapPeriod | null>(null);

  // Framing selection
  const [selectedFramingType, setSelectedFramingType] = useState<string>('sabbatical');
  const [expandedFramingType, setExpandedFramingType] = useState<string | null>(null);

  // Follow-up answers
  const [followUpAnswers, setFollowUpAnswers] = useState<Record<string, string | string[]>>({});

  // Generation state
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  // Draft state
  const [currentDraft, setCurrentDraft] = useState<GapFramingResult | null>(null);
  const [activeDraftTab, setActiveDraftTab] = useState<DraftTab>('summary');

  // Edited drafts (keyed by tab)
  const [editedDrafts, setEditedDrafts] = useState<Partial<Record<DraftTab, string>>>({});

  // Version history
  const [draftHistory, setDraftHistory] = useState<DraftVersion[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);

  // AbortController ref
  const abortRef = useRef<AbortController | null>(null);

  // Client-side cache
  const cacheRef = useRef<Map<string, CacheEntry>>(new Map());
  const CACHE_TTL = 30 * 60 * 1000;

  // ── Detection ──────────────────────────────────────────────────────────────

  const runDetection = useCallback(async () => {
    setIsDetecting(true);
    setDetectError(null);
    try {
      // Use the exported pure-JS function directly (no API call needed for detection)
      const { analyzeCareerGap } = await import('@/lib/gemini');
      const result = await analyzeCareerGap(workExperience, education);
      setDetectionResult(result);
      setStep('results');
      if (result.hasGaps) {
        console.log('gap_detected', { count: result.gaps.length });
      }
    } catch (err: any) {
      setDetectError('Unable to analyze your career timeline. Please try again.');
      setStep('results');
    } finally {
      setIsDetecting(false);
    }
  }, [workExperience, education]);

  useEffect(() => {
    runDetection();
    return () => { abortRef.current?.abort(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Follow-up reset on framing change ─────────────────────────────────────

  useEffect(() => {
    setFollowUpAnswers({});
  }, [selectedFramingType]);

  // ── Generate Draft ─────────────────────────────────────────────────────────

  const handleGenerate = async (bypassCache = false) => {
    if (!selectedGap) return;

    // Abort in-flight
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    const { signal } = abortRef.current;

    const cacheKey = `${selectedGap.startDate}|${selectedGap.endDate}|${selectedFramingType}|${JSON.stringify(followUpAnswers)}`;
    const now = Date.now();

    if (!bypassCache) {
      const cached = cacheRef.current.get(cacheKey);
      if (cached && now - cached.createdAt < CACHE_TTL) {
        setCurrentDraft(cached.result);
        setEditedDrafts({});
        setStep('preview');
        toast.success('Loaded from cache. Click Regenerate for a fresh draft.');
        return;
      }
    }

    setIsGenerating(true);
    setGenerateError(null);
    setStep('generating');
    console.log('gap_draft_generated', { framingType: selectedFramingType, gapDuration: selectedGap.durationMonths });
    const loaderToast = toast.loading('AI is crafting your professional framing...');

    try {
      const res = await fetch('/api/ai?action=gap-framing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gap: selectedGap,
          framingType: selectedFramingType,
          userContext: followUpAnswers,
        }),
        signal,
      });
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const data: GapFramingResult = await res.json();
      if ((data as any).error) throw new Error((data as any).error);

      cacheRef.current.set(cacheKey, { result: data, createdAt: now });
      // Prune expired
      cacheRef.current.forEach((v, k) => { if (now - v.createdAt >= CACHE_TTL) cacheRef.current.delete(k); });

      setCurrentDraft(data);
      setEditedDrafts({});

      // Push to version history
      const version: DraftVersion = {
        id: `${Date.now()}`,
        timestamp: new Date().toISOString(),
        framingType: selectedFramingType,
        framingTitle: data.selectedFraming.title,
        draft: data.draft,
      };
      setDraftHistory(prev => {
        const next = [...prev, version];
        setHistoryIdx(next.length - 1);
        return next;
      });

      setStep('preview');
      toast.dismiss(loaderToast);
      toast.success('Professional framing generated!');
    } catch (err: any) {
      if (err.name === 'AbortError') return;
      const msg = !navigator.onLine
        ? 'You appear to be offline. Check your connection and try again.'
        : err.message || 'Generation failed. Please try again.';
      setGenerateError(msg);
      setStep('follow-up');
      toast.dismiss(loaderToast);
      toast.error(msg);
    } finally {
      if (abortRef.current?.signal === signal) setIsGenerating(false);
    }
  };

  // ── Version Navigation ─────────────────────────────────────────────────────

  const navigateHistory = (dir: 'prev' | 'next') => {
    const newIdx = dir === 'prev' ? historyIdx - 1 : historyIdx + 1;
    if (newIdx < 0 || newIdx >= draftHistory.length) return;
    const version = draftHistory[newIdx];
    setCurrentDraft(prev => prev ? {
      ...prev,
      draft: version.draft,
      selectedFraming: { ...prev.selectedFraming, type: version.framingType, title: version.framingTitle }
    } : null);
    setEditedDrafts({});
    setHistoryIdx(newIdx);
    const dir2 = dir === 'prev' ? 'gap_version_previous' : 'gap_version_next';
    console.log(dir2);
    toast.success(`Loaded version ${newIdx + 1} of ${draftHistory.length}`);
  };

  // ── Accept Actions ─────────────────────────────────────────────────────────

  const getActiveText = () => {
    if (!currentDraft) return '';
    return editedDrafts[activeDraftTab] ?? getDraftText(currentDraft.draft, activeDraftTab);
  };

  const handleCopy = async (text?: string) => {
    const t = text ?? getActiveText();
    try {
      await navigator.clipboard.writeText(t);
      console.log('gap_copy', { tab: activeDraftTab });
      toast.success('Copied to clipboard!');
    } catch { toast.error('Copy failed — please copy manually.'); }
  };

  const handleAppendToSummary = () => {
    const t = getActiveText();
    if (!t) return;
    const current = watch('personalInfo.summary') || '';
    const newSummary = current ? `${current}\n\n${t}` : t;
    setValue('personalInfo.summary', newSummary, { shouldDirty: true, shouldTouch: true });
    console.log('gap_accept', { action: 'append-summary' });
    toast.success('Appended to Professional Summary!');
  };

  const handleDownload = (format: 'txt' | 'md') => {
    if (!currentDraft) return;
    const d = currentDraft.draft;
    const lines = [
      format === 'md' ? `# Career Gap Framing — ${currentDraft.selectedFraming.title}` : `CAREER GAP FRAMING — ${currentDraft.selectedFraming.title.toUpperCase()}`,
      '',
      format === 'md' ? '## Professional Summary Version' : 'PROFESSIONAL SUMMARY VERSION',
      d.professionalSummaryVersion,
      '',
      format === 'md' ? '## Experience Entry Version' : 'EXPERIENCE ENTRY VERSION',
      d.experienceEntryVersion,
      '',
      format === 'md' ? '## LinkedIn About Version' : 'LINKEDIN ABOUT VERSION',
      d.linkedinAboutVersion,
      '',
      format === 'md' ? '## Interview Explanation' : 'INTERVIEW EXPLANATION',
      d.interviewExplanationVersion,
      '',
      format === 'md' ? '## Cover Letter Version' : 'COVER LETTER VERSION',
      d.coverLetterVersion,
      '',
      format === 'md' ? '## Short ATS Version' : 'SHORT ATS VERSION',
      d.shortAtsVersion,
      '',
      '---',
      `AI Draft — Review Before Accepting | Scores: Confidence ${d.confidenceScore}/100 | Readability ${d.readabilityScore}/100 | ATS ${d.atsFriendlinessScore}/100`,
    ].join('\n');
    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gap-framing.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    console.log('gap_download', { format });
    toast.success(`Downloaded as gap-framing.${format}`);
  };

  const handleReject = () => {
    console.log('gap_reject');
    setCurrentDraft(null);
    setEditedDrafts({});
    setStep('select-framing');
    toast.success('Suggestion rejected. Choose a different framing.');
  };

  // ── Follow-up form ─────────────────────────────────────────────────────────

  const selectedFramingOption = GAP_FRAMING_OPTIONS.find(o => o.type === selectedFramingType) || GAP_FRAMING_OPTIONS[0];

  const updateAnswer = (id: string, value: string | string[]) => {
    setFollowUpAnswers(prev => ({ ...prev, [id]: value }));
  };

  const toggleMultiSelect = (id: string, val: string) => {
    setFollowUpAnswers(prev => {
      const current = (prev[id] as string[]) || [];
      const updated = current.includes(val) ? current.filter(v => v !== val) : [...current, val];
      return { ...prev, [id]: updated };
    });
  };

  // ── Render ─────────────────────────────────────────────────────────────────

  // DETECTING
  if (step === 'detecting' || isDetecting) {
    return (
      <div className="space-y-4 animate-fade-in" aria-busy="true" aria-label="Detecting career gaps">
        <div className="p-4 bg-slate-900/30 border border-slate-800 rounded-2xl space-y-3">
          <div className="flex items-center gap-2">
            <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
            <span className="text-xs font-bold text-slate-300">Analyzing your career timeline...</span>
          </div>
          <div className="space-y-2">
            <ShimmerLine h="2" />
            <ShimmerLine w="5/6" h="2" />
            <ShimmerLine w="4/6" h="2" />
          </div>
        </div>
      </div>
    );
  }

  // RESULTS (no gaps or gap list)
  if (step === 'results') {
    if (detectError) {
      return (
        <div className="p-4 rounded-2xl bg-rose-500/8 border border-rose-500/20 animate-fade-in">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-rose-400" />
            <span className="text-xs font-bold text-rose-300">Analysis Error</span>
          </div>
          <p className="text-[10px] text-rose-400 mb-3">{detectError}</p>
          <button type="button" onClick={runDetection} className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl transition-all cursor-pointer">
            <RefreshCw className="w-3 h-3" /> Retry Analysis
          </button>
        </div>
      );
    }

    const noGaps = !detectionResult?.hasGaps;

    return (
      <div className="space-y-4 animate-fade-in">
        {/* Timeline */}
        {detectionResult && detectionResult.timelineEntries.length > 0 && (
          <TimelineVisualization
            entries={detectionResult.timelineEntries}
            gaps={detectionResult.gaps}
            selectedGap={selectedGap}
            onGapClick={(gap) => { setSelectedGap(gap); setStep('select-framing'); console.log('gap_framing_selected', { gap: gap.label }); }}
          />
        )}

        {noGaps ? (
          // Empty state — no gaps
          <div className="p-4 rounded-2xl bg-emerald-500/8 border border-emerald-500/20">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold text-emerald-300">Consistent Timeline</span>
            </div>
            <p className="text-[10px] text-emerald-400/80 leading-relaxed">
              Your career timeline appears consistent. No significant employment gaps detected.
            </p>
            {workExperience.length === 0 && (
              <p className="text-[9px] text-slate-500 mt-2">Add work experience to enable gap detection.</p>
            )}
          </div>
        ) : (
          // Gap list
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-amber-500/8 border border-amber-500/20">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-amber-300">
                  {detectionResult!.gaps.length} career gap{detectionResult!.gaps.length > 1 ? 's' : ''} detected
                </span>
              </div>
              <p className="text-[9.5px] text-amber-400/70 mt-1 leading-relaxed">
                I noticed {detectionResult!.gaps.length > 1 ? 'some gaps' : 'a gap'} in your career timeline. How would you like to present {detectionResult!.gaps.length > 1 ? 'these periods' : 'this period'}?
              </p>
            </div>

            {detectionResult!.gaps.map((gap, i) => (
              <div
                key={i}
                className={`p-3 rounded-xl border transition-all ${
                  selectedGap?.startDate === gap.startDate
                    ? 'border-indigo-500/60 bg-indigo-500/8'
                    : 'border-slate-800 bg-slate-900/20 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="text-[11px] font-bold text-white">{gap.label}</span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[8.5px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                        {gap.durationMonths} month{gap.durationMonths !== 1 ? 's' : ''}
                      </span>
                      <span className="text-[8px] text-slate-500">• Click to get advice</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGap(gap);
                      setStep('select-framing');
                      console.log('gap_framing_selected', { gap: gap.label });
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 text-[10px] font-bold text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/20 rounded-xl transition-all cursor-pointer shrink-0"
                    aria-label={`Get advice for gap ${gap.label}`}
                  >
                    Get Advice <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={runDetection}
          className="flex items-center gap-1.5 text-[9px] text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" /> Rerun detection
        </button>
      </div>
    );
  }

  // SELECT FRAMING
  if (step === 'select-framing') {
    return (
      <div className="space-y-4 animate-fade-in">
        {/* Back */}
        <button type="button" onClick={() => setStep('results')} className="flex items-center gap-1 text-[9px] text-slate-500 hover:text-slate-300 transition-colors cursor-pointer">
          <ChevronLeft className="w-3 h-3" /> Back to timeline
        </button>

        {/* Gap info */}
        {selectedGap && (
          <div className="p-3 rounded-xl bg-amber-500/8 border border-amber-500/20">
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <div>
                <div className="text-[10px] font-bold text-amber-300">{selectedGap.label}</div>
                <div className="text-[8.5px] text-amber-400/70">{selectedGap.durationMonths} months · How would you like to frame this?</div>
              </div>
            </div>
          </div>
        )}

        {/* Timeline mini */}
        {detectionResult && detectionResult.timelineEntries.length > 0 && (
          <TimelineVisualization
            entries={detectionResult.timelineEntries}
            gaps={detectionResult.gaps}
            selectedGap={selectedGap}
            onGapClick={(gap) => setSelectedGap(gap)}
          />
        )}

        <div className="text-[9px] font-bold uppercase tracking-widest text-slate-500">Choose a framing</div>

        <div className="space-y-2">
          {GAP_FRAMING_OPTIONS.map(option => (
            <FramingCard
              key={option.type}
              option={option}
              selected={selectedFramingType === option.type}
              onSelect={() => setSelectedFramingType(option.type)}
              expanded={expandedFramingType === option.type}
              onToggleExpand={() => setExpandedFramingType(prev => prev === option.type ? null : option.type)}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={() => { setStep('follow-up'); console.log('gap_followup_completed', { framingType: selectedFramingType }); }}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all shadow-md shadow-indigo-500/20 cursor-pointer"
        >
          Continue <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  // FOLLOW-UP
  if (step === 'follow-up') {
    return (
      <div className="space-y-4 animate-fade-in">
        <button type="button" onClick={() => setStep('select-framing')} className="flex items-center gap-1 text-[9px] text-slate-500 hover:text-slate-300 transition-colors cursor-pointer">
          <ChevronLeft className="w-3 h-3" /> Back to framing
        </button>

        {/* Selected framing badge */}
        <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800 flex items-center gap-2.5">
          <span className="text-xl" role="img" aria-hidden>{selectedFramingOption.icon}</span>
          <div>
            <div className="text-[11px] font-bold text-white">{selectedFramingOption.title}</div>
            <div className="text-[8.5px] text-slate-400">{selectedGap?.label}</div>
          </div>
          <button type="button" onClick={() => setStep('select-framing')} className="ml-auto text-slate-500 hover:text-slate-300 cursor-pointer" aria-label="Change framing">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="text-[9px] font-bold uppercase tracking-widest text-slate-500">Tell us more (optional questions help improve your draft)</div>

        <div className="space-y-4">
          {selectedFramingOption.followUpQuestions.map(q => (
            <div key={q.id} className="space-y-2">
              <label className="block">
                <span className="text-[10px] font-semibold text-slate-200">{q.question}</span>
                {q.optional && <span className="ml-1.5 text-[8px] text-slate-500">(optional)</span>}
              </label>

              {q.inputType === 'text' && (
                <textarea
                  value={(followUpAnswers[q.id] as string) || ''}
                  onChange={e => updateAnswer(q.id, e.target.value)}
                  rows={2}
                  placeholder="Type your answer here..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-[9.5px] text-white placeholder-slate-600 focus:ring-1 focus:ring-indigo-500 focus:outline-none leading-relaxed resize-none"
                  aria-label={q.question}
                />
              )}

              {q.inputType === 'radio' && q.options && (
                <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={q.question}>
                  {q.options.map(opt => {
                    const checked = followUpAnswers[q.id] === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        role="radio"
                        aria-checked={checked}
                        onClick={() => updateAnswer(q.id, checked ? '' : opt)}
                        className={`text-[9px] px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                          checked
                            ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300'
                            : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-300'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}

              {q.inputType === 'multiselect' && q.options && (
                <div className="flex flex-wrap gap-1.5" role="group" aria-label={q.question}>
                  {q.options.map(opt => {
                    const selected = ((followUpAnswers[q.id] as string[]) || []).includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleMultiSelect(q.id, opt)}
                        className={`text-[9px] px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                          selected
                            ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300'
                            : 'bg-slate-900/40 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-300'
                        }`}
                      >
                        {selected && '✓ '}{opt}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>

        {generateError && (
          <p className="text-rose-400 text-[10px] flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" /> {generateError}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => handleGenerate(false)}
            disabled={isGenerating}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl disabled:opacity-40 transition-all shadow-md shadow-indigo-500/20 cursor-pointer"
            aria-label="Generate professional draft"
          >
            {isGenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Generate Draft
          </button>
          <button
            type="button"
            onClick={() => handleGenerate(false)}
            className="px-3 py-2.5 text-[10px] font-bold text-slate-400 bg-slate-900/40 border border-slate-800 hover:border-slate-700 rounded-xl transition-all cursor-pointer"
            title="Skip questions and generate"
          >
            Skip & Generate
          </button>
        </div>
      </div>
    );
  }

  // GENERATING (shimmer)
  if (step === 'generating') {
    return (
      <div className="space-y-4 animate-fade-in" aria-busy="true" aria-label="Generating career gap framing">
        <div className="p-4 bg-slate-900/30 border border-slate-800 rounded-2xl space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
            <span className="text-xs font-bold text-slate-300">Crafting your professional framing...</span>
          </div>
          <p className="text-[9.5px] text-slate-500">Generating 6 tailored versions based on your context.</p>
          <div className="space-y-2 pt-2">
            {[...Array(4)].map((_, i) => (
              <ShimmerLine key={i} w={i % 2 === 0 ? 'full' : '5/6'} h="2" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // PREVIEW
  if (step === 'preview' && currentDraft) {
    const activeText = getActiveText();

    return (
      <div className="space-y-4 animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => setStep('follow-up')} className="flex items-center gap-1 text-[9px] text-slate-500 hover:text-slate-300 transition-colors cursor-pointer">
            <ChevronLeft className="w-3 h-3" /> Back
          </button>
          {/* Version navigation */}
          {draftHistory.length > 1 && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => navigateHistory('prev')}
                disabled={historyIdx <= 0}
                className="p-1 text-slate-500 hover:text-slate-300 disabled:opacity-30 transition-colors cursor-pointer"
                aria-label="Previous version"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-[9px] text-slate-500">{historyIdx + 1}/{draftHistory.length}</span>
              <button
                type="button"
                onClick={() => navigateHistory('next')}
                disabled={historyIdx >= draftHistory.length - 1}
                className="p-1 text-slate-500 hover:text-slate-300 disabled:opacity-30 transition-colors cursor-pointer"
                aria-label="Next version"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => handleGenerate(true)}
            disabled={isGenerating}
            className="flex items-center gap-1 text-[9px] font-bold text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
            title="Regenerate fresh draft (bypasses cache)"
          >
            <RefreshCw className="w-3 h-3" /> Regenerate
          </button>
        </div>

        {/* AI Draft label */}
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-1.5">
            <span className="text-xl" role="img" aria-hidden>{currentDraft.selectedFraming.icon}</span>
            <div>
              <div className="text-[11px] font-bold text-white">{currentDraft.selectedFraming.title}</div>
              <div className="text-[8px] font-bold text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded-full border border-amber-500/20 inline-block mt-0.5">
                AI Draft — Review Before Accepting
              </div>
            </div>
          </div>
        </div>

        {/* Score badges */}
        <div className="grid grid-cols-3 gap-2">
          <ScoreBadge label="Confidence" score={currentDraft.draft.confidenceScore} icon={<Star className="w-2.5 h-2.5 text-current" />} />
          <ScoreBadge label="Readability" score={currentDraft.draft.readabilityScore} icon={<BarChart3 className="w-2.5 h-2.5 text-current" />} />
          <ScoreBadge label="ATS" score={currentDraft.draft.atsFriendlinessScore} icon={<Zap className="w-2.5 h-2.5 text-current" />} />
        </div>

        {/* Draft tabs */}
        <div className="flex border-b border-slate-800 gap-0.5 overflow-x-auto scrollbar-none">
          {DRAFT_TABS.map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveDraftTab(tab.id)}
              className={`flex items-center gap-1 px-2 py-1.5 text-[8.5px] font-bold whitespace-nowrap transition-all border-b-2 ${
                activeDraftTab === tab.id
                  ? 'border-indigo-500 text-indigo-400'
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              {tab.icon}{tab.label}
            </button>
          ))}
        </div>

        {/* Editable draft textarea */}
        <div className="space-y-2">
          <textarea
            value={editedDrafts[activeDraftTab] ?? getDraftText(currentDraft.draft, activeDraftTab)}
            onChange={e => setEditedDrafts(prev => ({ ...prev, [activeDraftTab]: e.target.value }))}
            rows={activeDraftTab === 'experience' ? 7 : activeDraftTab === 'linkedin' || activeDraftTab === 'interview' ? 5 : 4}
            className="w-full bg-slate-950/80 border border-slate-800 rounded-xl p-3 text-[9.5px] text-slate-200 leading-relaxed focus:ring-1 focus:ring-indigo-500 focus:outline-none resize-none font-light"
            aria-label={`Editable draft for ${activeDraftTab}`}
          />
          {editedDrafts[activeDraftTab] !== undefined && editedDrafts[activeDraftTab] !== getDraftText(currentDraft.draft, activeDraftTab) && (
            <button
              type="button"
              onClick={() => setEditedDrafts(prev => { const next = { ...prev }; delete next[activeDraftTab]; return next; })}
              className="text-[8.5px] text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
            >
              ↩ Restore original
            </button>
          )}
        </div>

        {/* Action buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleCopy()}
            className="flex items-center justify-center gap-1.5 px-3 py-2 text-[10px] font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-xl transition-all cursor-pointer"
            aria-label="Copy to clipboard"
          >
            <Copy className="w-3 h-3" /> Copy
          </button>
          <button
            type="button"
            onClick={handleAppendToSummary}
            className="flex items-center justify-center gap-1.5 px-3 py-2 text-[10px] font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all shadow-sm shadow-indigo-500/20 cursor-pointer"
            aria-label="Append to Professional Summary"
          >
            <ThumbsUp className="w-3 h-3" /> Add to Summary
          </button>
        </div>

        {/* Export row */}
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-900">
          <button type="button" onClick={() => handleDownload('txt')} className="flex items-center gap-1 text-[8.5px] font-bold text-slate-500 hover:text-slate-300 transition-colors cursor-pointer">
            <Download className="w-3 h-3" /> TXT
          </button>
          <button type="button" onClick={() => handleDownload('md')} className="flex items-center gap-1 text-[8.5px] font-bold text-slate-500 hover:text-slate-300 transition-colors cursor-pointer">
            <Download className="w-3 h-3" /> Markdown
          </button>
          <button type="button" onClick={() => handleCopy(currentDraft.draft.interviewExplanationVersion)} className="flex items-center gap-1 text-[8.5px] font-bold text-slate-500 hover:text-slate-300 transition-colors cursor-pointer">
            <Copy className="w-3 h-3" /> Copy Interview Answer
          </button>
          <button type="button" onClick={() => handleCopy(currentDraft.draft.linkedinAboutVersion)} className="flex items-center gap-1 text-[8.5px] font-bold text-slate-500 hover:text-slate-300 transition-colors cursor-pointer">
            <Copy className="w-3 h-3" /> Copy LinkedIn
          </button>
          <button
            type="button"
            onClick={handleReject}
            className="ml-auto flex items-center gap-1 text-[8.5px] font-bold text-rose-500 hover:text-rose-400 transition-colors cursor-pointer"
          >
            <X className="w-3 h-3" /> Reject
          </button>
        </div>

        {/* Try a different gap */}
        {detectionResult && detectionResult.gaps.length > 1 && (
          <div className="pt-2 border-t border-slate-900">
            <p className="text-[8.5px] text-slate-600 mb-1.5">Other detected gaps:</p>
            <div className="flex flex-wrap gap-1.5">
              {detectionResult.gaps.filter(g => g.startDate !== selectedGap?.startDate).map((g, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => { setSelectedGap(g); setCurrentDraft(null); setEditedDrafts({}); setStep('select-framing'); }}
                  className="text-[8.5px] font-bold text-slate-500 hover:text-indigo-400 bg-slate-900/40 px-2 py-0.5 rounded-full border border-slate-800 hover:border-indigo-500/30 transition-all cursor-pointer"
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}
