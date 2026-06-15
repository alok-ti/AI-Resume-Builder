'use client';

import React, { useState, useEffect, useTransition } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  fetchJobApplications, 
  createJobApplication, 
  updateJobApplicationStatus, 
  updateJobApplication, 
  deleteJobApplication 
} from '@/app/dashboard/job-tracker-actions';
import { 
  Trophy, 
  Plus, 
  Trash2, 
  Edit3, 
  Building, 
  Briefcase, 
  DollarSign, 
  Link as LinkIcon, 
  FileText, 
  ArrowRight,
  ArrowLeft,
  X,
  CheckCircle,
  Loader2,
  ExternalLink,
  Calendar
} from 'lucide-react';
import { fadeInUpVariants, scaleInVariants } from './dashboard-animation-utils';

interface JobTrackerSectionProps {
  resumes: any[];
  showToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

const STAGES = [
  { id: 'applied', label: 'Applied', color: 'border-blue-500/20 text-blue-400 bg-blue-500/5', glow: 'shadow-blue-500/10' },
  { id: 'interviewing', label: 'Interviewing', color: 'border-amber-500/20 text-amber-400 bg-amber-500/5', glow: 'shadow-amber-500/10' },
  { id: 'offered', label: 'Offer Received', color: 'border-emerald-500/20 text-emerald-400 bg-emerald-500/5', glow: 'shadow-emerald-500/10' },
  { id: 'rejected', label: 'Rejected', color: 'border-rose-500/20 text-rose-400 bg-rose-500/5', glow: 'shadow-rose-500/10' }
];

export function JobTrackerSection({ resumes, showToast }: JobTrackerSectionProps) {
  const [applications, setApplications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState<string | null>(null);

  // Form Fields
  const [company, setCompany] = useState('');
  const [position, setPosition] = useState('');
  const [status, setStatus] = useState('applied');
  const [salary, setSalary] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [resumeId, setResumeId] = useState('');

  const [isSaving, startSaveTransition] = useTransition();
  const [isDraggingOver, setIsDraggingOver] = useState<Record<string, boolean>>({});

  const loadApplications = async (showLoading = false) => {
    if (showLoading) {
      setTimeout(() => setIsLoading(true), 0);
    }
    try {
      const data = await fetchJobApplications();
      setApplications(data);
    } catch (err) {
      console.error(err);
      showToast('Failed to load applications', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadApplications(false);
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOpenCreate = (initialStage: string = 'applied') => {
    setCompany('');
    setPosition('');
    setStatus(initialStage);
    setSalary('');
    setJobUrl('');
    setNotes('');
    setResumeId(resumes[0]?.id || '');
    setCurrentId(null);
    setIsEditing(false);
    setIsOpen(true);
  };

  const handleOpenEdit = (app: any) => {
    setCompany(app.company);
    setPosition(app.position);
    setStatus(app.status);
    setSalary(app.salary || '');
    setJobUrl(app.job_url || '');
    setNotes(app.notes || '');
    setResumeId(app.resume_id || '');
    setCurrentId(app.id);
    setIsEditing(true);
    setIsOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company || !position) {
      showToast('Company and Position are required fields', 'error');
      return;
    }

    startSaveTransition(async () => {
      try {
        if (isEditing && currentId) {
          const res = await updateJobApplication(currentId, {
            company,
            position,
            status,
            salary,
            jobUrl,
            notes,
            resumeId: resumeId || undefined
          });
          if (res.success) {
            showToast('Application updated successfully', 'success');
            setIsOpen(false);
            loadApplications(true);
          } else {
            showToast(res.error || 'Failed to update', 'error');
          }
        } else {
          const res = await createJobApplication({
            company,
            position,
            status,
            salary,
            jobUrl,
            notes,
            resumeId: resumeId || undefined
          });
          if (res.success) {
            showToast('Application added successfully', 'success');
            setIsOpen(false);
            loadApplications(true);
          } else {
            showToast(res.error || 'Failed to add application', 'error');
          }
        }
      } catch (err) {
        console.error(err);
        showToast('An error occurred during save', 'error');
      }
    });
  };

  const handleStatusShift = async (id: string, currentStatus: string, direction: 'left' | 'right') => {
    const currentIdx = STAGES.findIndex(s => s.id === currentStatus);
    const nextIdx = currentIdx + (direction === 'right' ? 1 : -1);
    if (nextIdx < 0 || nextIdx >= STAGES.length) return;

    const targetStatus = STAGES[nextIdx].id;
    try {
      const res = await updateJobApplicationStatus(id, targetStatus);
      if (res.success) {
        setApplications(prev => prev.map(app => app.id === id ? { ...app, status: targetStatus } : app));
        showToast(`Moved to ${STAGES[nextIdx].label}`, 'success');
      } else {
        showToast(res.error || 'Failed to move status', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Error shifting stage', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this application tracking card?')) {
      try {
        const res = await deleteJobApplication(id);
        if (res.success) {
          showToast('Application removed', 'success');
          loadApplications(true);
        } else {
          showToast(res.error || 'Failed to delete', 'error');
        }
      } catch (err) {
        console.error(err);
        showToast('Failed to delete application', 'error');
      }
    }
  };

  // Drag and Drop Handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, stageId: string) => {
    e.preventDefault();
    if (!isDraggingOver[stageId]) {
      setIsDraggingOver(prev => ({ ...prev, [stageId]: true }));
    }
  };

  const handleDragLeave = (stageId: string) => {
    setIsDraggingOver(prev => ({ ...prev, [stageId]: false }));
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: string) => {
    e.preventDefault();
    setIsDraggingOver(prev => ({ ...prev, [targetStatus]: false }));
    const id = e.dataTransfer.getData('text/plain');
    if (!id) return;

    const app = applications.find(a => a.id === id);
    if (!app || app.status === targetStatus) return;

    try {
      // Optimistically update local state
      setApplications(prev => prev.map(a => a.id === id ? { ...a, status: targetStatus } : a));
      const res = await updateJobApplicationStatus(id, targetStatus);
      if (res.success) {
        const stageLabel = STAGES.find(s => s.id === targetStatus)?.label || targetStatus;
        showToast(`Moved to ${stageLabel}`, 'success');
      } else {
        // Revert on failure
        loadApplications(false);
        showToast(res.error || 'Failed to move status', 'error');
      }
    } catch (err) {
      console.error(err);
      loadApplications(false);
      showToast('Error shifting stage', 'error');
    }
  };

  // Group applications by stage
  const groupedApps = STAGES.reduce((acc, stage) => {
    acc[stage.id] = applications.filter(app => app.status === stage.id);
    return acc;
  }, {} as Record<string, any[]>);

  return (
    <div className="space-y-6 font-mono select-none">
      {/* Header Panel */}
      <div className="glass-hologram-premium rounded-3xl p-6 shadow-2xl border border-slate-900 flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="space-y-1.5 text-center md:text-left">
          <h2 className="text-lg font-bold text-white flex items-center gap-2 justify-center md:justify-start">
            <Trophy className="w-5 h-5 text-indigo-400" />
            AI Career Tracker
          </h2>
          <p className="text-slate-400 text-xxs leading-relaxed font-light">
            Organize, update, and manage your job applications across hiring cycles on a holographic Kanban board.
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleOpenCreate('applied')}
          className="flex items-center gap-1.5 px-4 py-2.5 text-xxs font-extrabold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all shadow-md shadow-indigo-500/10 cursor-pointer border border-indigo-500/30 uppercase tracking-wider shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Card
        </button>
      </div>

      {/* Kanban Stages Columns Grid */}
      {isLoading ? (
        <div className="flex flex-col justify-center items-center py-20 gap-3 border border-slate-900 bg-slate-950/20 rounded-3xl">
          <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
          <span className="text-xxs text-slate-500 font-bold uppercase tracking-widest">Decoding tracker database...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
          {STAGES.map((stage) => {
            const appsInStage = groupedApps[stage.id] || [];
            const isTargetOver = isDraggingOver[stage.id];

            return (
              <div 
                key={stage.id} 
                onDragOver={(e) => handleDragOver(e, stage.id)}
                onDragLeave={() => handleDragLeave(stage.id)}
                onDrop={(e) => handleDrop(e, stage.id)}
                className={`bg-slate-950/45 border rounded-2xl p-4 space-y-4 max-h-[80vh] flex flex-col transition-all duration-300 backdrop-blur-md ${
                  isTargetOver ? 'border-indigo-500 bg-slate-900/60 shadow-lg scale-[1.01]' : 'border-slate-900'
                }`}
              >
                {/* Column header */}
                <div className="flex justify-between items-center border-b border-slate-900/80 pb-3 shrink-0">
                  <span className="text-xxs uppercase tracking-wider font-black flex items-center gap-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${
                      stage.id === 'applied' ? 'bg-blue-500 shadow-blue-500/50' :
                      stage.id === 'interviewing' ? 'bg-amber-500 shadow-amber-500/50' :
                      stage.id === 'offered' ? 'bg-emerald-500 shadow-emerald-500/50' : 'bg-rose-500 shadow-rose-500/50'
                    } shadow-[0_0_8px_rgba(255,255,255,0.4)]`} />
                    {stage.label}
                  </span>
                  <span className="text-[9.5px] bg-slate-900 border border-slate-800 px-2.5 py-0.5 rounded-full text-slate-400 font-extrabold">
                    {appsInStage.length}
                  </span>
                </div>

                {/* Cards Scroll Container */}
                <div className="flex-grow overflow-y-auto space-y-3.5 pr-0.5 min-h-[180px] scrollbar-thin">
                  {appsInStage.length === 0 ? (
                    <div className="h-[140px] border border-dashed border-slate-900 rounded-xl flex flex-col items-center justify-center text-center p-4 transition-all hover:bg-slate-950/20">
                      <Briefcase className="w-5 h-5 text-slate-800 mb-2" />
                      <button
                        type="button"
                        onClick={() => handleOpenCreate(stage.id)}
                        className="text-[9px] text-slate-500 hover:text-indigo-400 font-bold uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        + Create Card
                      </button>
                    </div>
                  ) : (
                    <AnimatePresence mode="popLayout">
                      {appsInStage.map((app, idx) => (
                        <div
                          key={app.id}
                          draggable
                          onDragStart={(e) => handleDragStart(e, app.id)}
                          className="cursor-grab active:cursor-grabbing"
                        >
                          <motion.div 
                            layoutId={app.id}
                            className="p-4 bg-slate-950/85 border border-slate-900 hover:border-slate-700/60 rounded-xl flex flex-col gap-3.5 group/card shadow-inner transition-all duration-200 hover:translate-y-[-2px]"
                          >
                          {/* Title details */}
                          <div className="space-y-1">
                            <div className="flex justify-between items-start gap-2">
                              <h4 className="font-bold text-xxs text-slate-100 line-clamp-1">
                                {app.position}
                              </h4>
                              <div className="flex items-center gap-1 opacity-0 group-hover/card:opacity-100 transition-opacity shrink-0">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEdit(app)}
                                  className="text-slate-500 hover:text-indigo-450 p-1 rounded hover:bg-slate-900 transition-colors cursor-pointer"
                                  title="Edit details"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(app.id)}
                                  className="text-slate-500 hover:text-rose-450 p-1 rounded hover:bg-slate-900 transition-colors cursor-pointer"
                                  title="Delete card"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>

                            <div className="text-[10px] text-slate-400 flex items-center gap-1.5 font-light">
                              <Building className="w-3 h-3 text-slate-600" />
                              <span className="font-medium text-slate-350">{app.company}</span>
                            </div>
                          </div>

                          {/* Metadata items list */}
                          {(app.salary || app.resumes || app.job_url) && (
                            <div className="space-y-1.5 pt-2 border-t border-slate-900 text-[9.5px] text-slate-500">
                              {app.salary && (
                                <div className="flex items-center gap-1.5">
                                  <DollarSign className="w-3 h-3 text-emerald-600/70" />
                                  <span className="text-slate-400">{app.salary}</span>
                                </div>
                              )}
                              {app.resumes && (
                                <div className="flex items-center gap-1.5 line-clamp-1">
                                  <FileText className="w-3 h-3 text-indigo-500/60" />
                                  <span className="text-slate-400 truncate italic">{app.resumes.title}</span>
                                </div>
                              )}
                              {app.job_url && (
                                <a
                                  href={app.job_url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 font-bold transition-colors"
                                >
                                  <LinkIcon className="w-3 h-3 text-indigo-500/50" />
                                  Link <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              )}
                            </div>
                          )}

                          {/* Transition controls for touch/accessibility */}
                          <div className="flex justify-between items-center mt-1 pt-2 border-t border-slate-900">
                            <button
                              type="button"
                              disabled={stage.id === 'applied'}
                              onClick={() => handleStatusShift(app.id, app.status, 'left')}
                              className="p-1 rounded bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-500 hover:text-slate-200 disabled:opacity-20 transition-all cursor-pointer"
                              title="Move Left"
                            >
                              <ArrowLeft className="w-3 h-3" />
                            </button>
                            
                            <span className="text-[8px] text-slate-600 font-mono flex items-center gap-1">
                              <Calendar className="w-2.5 h-2.5" />
                              {new Date(app.created_at).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit' })}
                            </span>

                            <button
                              type="button"
                              disabled={stage.id === 'rejected'}
                              onClick={() => handleStatusShift(app.id, app.status, 'right')}
                              className="p-1 rounded bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-500 hover:text-slate-200 disabled:opacity-20 transition-all cursor-pointer"
                              title="Move Right"
                            >
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>

                        </motion.div>
                      </div>
                    ))}
                    </AnimatePresence>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Editor Modal */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-md flex justify-center items-center p-4 overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="glass-modal border border-slate-800/80 rounded-3xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col"
            >
              {/* Modal Header */}
              <div className="px-6 py-4.5 border-b border-slate-900 flex justify-between items-center shrink-0">
                <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-indigo-400" />
                  {isEditing ? 'Edit Tracker Card' : 'Add Tracker Card'}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="text-slate-500 hover:text-white p-1 rounded hover:bg-slate-900 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={handleSave} className="p-6 space-y-4 font-mono text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Company Name */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Company Name *</label>
                    <input
                      type="text"
                      required
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="e.g. Google"
                      className="w-full bg-slate-950 border border-slate-900 hover:border-slate-800 rounded-xl px-3.5 py-2 text-xxs text-white placeholder-slate-700 focus:outline-none focus:border-indigo-500 font-medium"
                    />
                  </div>

                  {/* Position Title */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Position Title *</label>
                    <input
                      type="text"
                      required
                      value={position}
                      onChange={(e) => setPosition(e.target.value)}
                      placeholder="e.g. Frontend Lead"
                      className="w-full bg-slate-950 border border-slate-900 hover:border-slate-800 rounded-xl px-3.5 py-2 text-xxs text-white placeholder-slate-700 focus:outline-none focus:border-indigo-500 font-medium"
                    />
                  </div>

                  {/* Stage Status */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Application Stage</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-900 hover:border-slate-800 rounded-xl px-3.5 py-2 text-xxs text-white focus:outline-none focus:border-indigo-500 cursor-pointer font-medium"
                    >
                      {STAGES.map(s => (
                        <option key={s.id} value={s.id}>{s.label}</option>
                      ))}
                    </select>
                  </div>

                  {/* Target Salary */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Salary Range / Budget</label>
                    <input
                      type="text"
                      value={salary}
                      onChange={(e) => setSalary(e.target.value)}
                      placeholder="e.g. $140k - $160k"
                      className="w-full bg-slate-950 border border-slate-900 hover:border-slate-800 rounded-xl px-3.5 py-2 text-xxs text-white placeholder-slate-700 focus:outline-none focus:border-indigo-500 font-medium"
                    />
                  </div>

                  {/* Linked Resume */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Resume Submitted</label>
                    <select
                      value={resumeId}
                      onChange={(e) => setResumeId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-900 hover:border-slate-800 rounded-xl px-3.5 py-2 text-xxs text-white focus:outline-none focus:border-indigo-500 cursor-pointer font-medium"
                    >
                      <option value="">No Resume Link</option>
                      {resumes.map(r => (
                        <option key={r.id} value={r.id}>{r.title}</option>
                      ))}
                    </select>
                  </div>

                  {/* Job Link */}
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Job Listing URL</label>
                    <input
                      type="url"
                      value={jobUrl}
                      onChange={(e) => setJobUrl(e.target.value)}
                      placeholder="e.g. https://careers.google.com/..."
                      className="w-full bg-slate-950 border border-slate-900 hover:border-slate-800 rounded-xl px-3.5 py-2 text-xxs text-white placeholder-slate-700 focus:outline-none focus:border-indigo-500 font-medium"
                    />
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Notes & Comments</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={3}
                    placeholder="Insert interviewer names, preparation keynotes, dates..."
                    className="w-full bg-slate-950 border border-slate-900 hover:border-slate-800 rounded-xl p-3 text-xxs text-white placeholder-slate-700 focus:outline-none focus:border-indigo-500 leading-relaxed font-light font-mono"
                  />
                </div>

                {/* Modal Footer */}
                <div className="pt-4 border-t border-slate-900 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 rounded-xl text-xxs font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="px-4.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xxs font-extrabold uppercase tracking-wider flex items-center gap-1.5 disabled:opacity-40 transition-colors cursor-pointer border border-indigo-500/20"
                  >
                    {isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                    {isEditing ? 'Save' : 'Add Card'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
