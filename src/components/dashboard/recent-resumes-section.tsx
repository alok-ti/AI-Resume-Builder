'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { 
  Search, SlidersHorizontal, ArrowUpDown, Grid, List, 
  Trash2, Edit3, Copy, Loader2, Award, FileText, ChevronDown 
} from 'lucide-react';
import { scaleInVariants, staggerContainerVariants } from './dashboard-animation-utils';

interface RecentResumesSectionProps {
  resumes: any[];
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  deletingId: string | null;
  duplicatingId: string | null;
  getATSScore: (id: string) => number;
  formatDate: (dateStr: string) => string;
  getTemplateName: (tId: string) => string;
}

export function RecentResumesSection({
  resumes,
  onDelete,
  onDuplicate,
  deletingId,
  duplicatingId,
  getATSScore,
  formatDate,
  getTemplateName,
}: RecentResumesSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'completed'>('all');
  const [sortKey, setSortKey] = useState<'updated' | 'title' | 'ats'>('updated');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Search, Filter and Sort Logic
  const filteredAndSorted = React.useMemo(() => {
    let list = [...resumes];
    
    if (searchQuery.trim() !== '') {
      list = list.filter(r => r.title.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    if (statusFilter !== 'all') {
      list = list.filter(r => {
        const isCompleted = r.resume_data?.status === 'completed';
        return statusFilter === 'completed' ? isCompleted : !isCompleted;
      });
    }

    list.sort((a, b) => {
      if (sortKey === 'title') {
        return a.title.localeCompare(b.title);
      }
      if (sortKey === 'ats') {
        return getATSScore(b.id) - getATSScore(a.id);
      }
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });

    return list;
  }, [resumes, searchQuery, statusFilter, sortKey, getATSScore]);

  const templateThemesColors = {
    ats: 'from-cyan-500/10 to-blue-500/10 border-blue-500/15',
    tech: 'from-indigo-500/10 to-purple-500/10 border-purple-500/15',
    executive: 'from-purple-500/10 to-pink-500/10 border-pink-500/15',
    creative: 'from-pink-500/10 to-amber-500/10 border-amber-500/15',
  };

  const getThemeColors = (tId: string) => {
    return (templateThemesColors as any)[tId] || 'from-indigo-500/10 to-cyan-500/10 border-indigo-500/15';
  };

  return (
    <div className="space-y-6 font-mono select-none">
      
      {/* Filtering Header Panel */}
      <div className="flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between pb-3 border-b border-slate-900/60">
        <h3 className="text-sm font-black uppercase tracking-wider text-slate-100 flex items-center gap-2">
          <FileText className="w-4.5 h-4.5 text-indigo-400" />
          Active Workspace Directory
        </h3>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search Input bar */}
          <div className="relative w-full sm:w-60">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search document name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9.5 pr-4 py-2 bg-slate-950 border border-slate-900 focus:border-indigo-500 text-xs rounded-xl focus:outline-none placeholder-slate-600 text-white"
            />
          </div>

          {/* Status filter dropdown */}
          <div className="relative group">
            <button
              type="button"
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-900 hover:border-slate-800 text-xxs font-bold text-slate-400 hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Status: <span className="text-slate-100 uppercase">{statusFilter}</span>
              <ChevronDown className="w-3.5 h-3.5 ml-0.5" />
            </button>
            <div className="absolute right-0 mt-2.5 w-32 py-1.5 rounded-xl bg-slate-950/90 border border-slate-800/80 backdrop-blur-md opacity-0 scale-95 translate-y-2 pointer-events-none group-hover:opacity-100 group-hover:scale-100 group-hover:translate-y-0 group-hover:pointer-events-auto transition-all duration-200 z-[99]">
              <button type="button" onClick={() => setStatusFilter('all')} className="w-full text-left px-3.5 py-1 text-xxs text-slate-400 hover:text-white">All Status</button>
              <button type="button" onClick={() => setStatusFilter('draft')} className="w-full text-left px-3.5 py-1 text-xxs text-slate-400 hover:text-white">Drafts</button>
              <button type="button" onClick={() => setStatusFilter('completed')} className="w-full text-left px-3.5 py-1 text-xxs text-slate-400 hover:text-white">Completed</button>
            </div>
          </div>

          {/* Sort key dropdown */}
          <div className="relative group">
            <button
              type="button"
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-900 hover:border-slate-800 text-xxs font-bold text-slate-400 hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              Sort: <span className="text-slate-100 uppercase">{sortKey}</span>
              <ChevronDown className="w-3.5 h-3.5 ml-0.5" />
            </button>
            <div className="absolute right-0 mt-2.5 w-36 py-1.5 rounded-xl bg-slate-950/90 border border-slate-800/80 backdrop-blur-md opacity-0 scale-95 translate-y-2 pointer-events-none group-hover:opacity-100 group-hover:scale-100 group-hover:translate-y-0 group-hover:pointer-events-auto transition-all duration-200 z-[99]">
              <button type="button" onClick={() => setSortKey('updated')} className="w-full text-left px-3.5 py-1 text-xxs text-slate-400 hover:text-white">Last Updated</button>
              <button type="button" onClick={() => setSortKey('title')} className="w-full text-left px-3.5 py-1 text-xxs text-slate-400 hover:text-white">Alphabetical</button>
              <button type="button" onClick={() => setSortKey('ats')} className="w-full text-left px-3.5 py-1 text-xxs text-slate-400 hover:text-white">ATS Match Score</button>
            </div>
          </div>

          {/* View mode toggle */}
          <div className="flex border border-slate-900 rounded-xl overflow-hidden p-0.5 bg-slate-950">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${viewMode === 'grid' ? 'bg-slate-900 text-indigo-400' : 'text-slate-500 hover:text-slate-350'}`}
              title="Grid View"
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${viewMode === 'list' ? 'bg-slate-900 text-indigo-400' : 'text-slate-500 hover:text-slate-350'}`}
              title="List View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Directory Content List */}
      {filteredAndSorted.length === 0 ? (
        <div className="py-20 text-center text-slate-500 text-xs font-light rounded-3xl border border-dashed border-slate-900 bg-slate-950/20">
          No matching documents active in this category path.
        </div>
      ) : viewMode === 'grid' ? (
        /* Grid Layout */
        <motion.div
          variants={staggerContainerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {filteredAndSorted.map((resume) => {
            const score = getATSScore(resume.id);
            const isDeleting = deletingId === resume.id;
            const isDuplicating = duplicatingId === resume.id;
            const isCompleted = resume.resume_data?.status === 'completed';

            return (
              <motion.div
                key={resume.id}
                variants={scaleInVariants(0.05)}
                className="glass-hologram-premium rounded-2xl p-5 border border-slate-900 flex flex-col justify-between hover:border-indigo-500/20 group relative"
              >
                <div className="space-y-4">
                  {/* Simulated Visual Preview thumbnail */}
                  <div className={`w-full aspect-[4/3] bg-gradient-to-tr ${getThemeColors(resume.template_id)} rounded-xl p-4 flex flex-col justify-between relative overflow-hidden`}>
                    <div className="absolute inset-0 bg-scanlines pointer-events-none opacity-[0.02]" />
                    
                    <div className="flex justify-between items-start">
                      <span className="text-[8px] px-1.5 py-0.5 rounded-md bg-slate-950/80 border border-slate-900 text-slate-400 tracking-wider font-bold">
                        {getTemplateName(resume.template_id)}
                      </span>
                      <div className="flex items-center gap-1 text-[9px] font-bold text-cyan-400 bg-slate-950/80 px-2 py-0.5 rounded-full border border-cyan-500/25 shadow-md">
                        <Award className="w-3.5 h-3.5" />
                        {score}% ATS
                      </div>
                    </div>

                    <div className="space-y-1 pt-4">
                      <span className="w-8 h-1.5 bg-white/20 rounded block" />
                      <span className="w-16 h-1 bg-white/10 rounded block" />
                      <span className="w-12 h-1 bg-white/10 rounded block" />
                    </div>
                  </div>

                  <div className="space-y-1 font-mono">
                    <h4 className="text-[11.5px] font-bold text-slate-100 truncate group-hover:text-indigo-400 transition-colors">
                      {resume.title}
                    </h4>
                    <div className="flex items-center justify-between text-[9px] text-slate-500 font-light pt-0.5">
                      <span>Updated: {formatDate(resume.updated_at)}</span>
                      <span className={`flex items-center gap-1 ${isCompleted ? 'text-emerald-400 font-bold' : 'text-slate-400'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${isCompleted ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
                        {isCompleted ? 'Completed' : 'Draft Workspace'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Control Action Buttons */}
                <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-900/50 mt-4">
                  <button
                    type="button"
                    disabled={isDuplicating}
                    onClick={() => onDuplicate(resume.id)}
                    className="p-1.5 rounded-lg border border-slate-900 bg-slate-950/60 hover:bg-slate-900 text-slate-400 hover:text-slate-100 cursor-pointer disabled:opacity-40 transition-colors"
                    title="Duplicate draft"
                  >
                    {isDuplicating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => onDelete(resume.id)}
                    className="p-1.5 rounded-lg border border-slate-900 bg-slate-950/60 hover:bg-rose-950/30 text-slate-500 hover:text-rose-450 cursor-pointer disabled:opacity-40 transition-colors"
                    title="Delete draft"
                  >
                    {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                  </button>

                  <Link
                    href={`/builder/${resume.id}`}
                    className="flex items-center gap-1 px-3 py-1.5 text-[10px] font-bold text-white bg-slate-900 border border-slate-850 hover:bg-slate-800 rounded-lg cursor-pointer transition-colors"
                  >
                    <Edit3 className="w-3 h-3 text-indigo-400" />
                    Edit
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      ) : (
        /* List Layout */
        <div className="bg-slate-950/45 border border-slate-900 rounded-2xl overflow-hidden p-4 backdrop-blur-md">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-900 text-slate-500 font-bold uppercase tracking-wider text-[9px]">
                  <th className="pb-3 pr-4">Resume Title</th>
                  <th className="pb-3 px-4 text-center">ATS Match</th>
                  <th className="pb-3 px-4">Template Model</th>
                  <th className="pb-3 px-4">Last Modified</th>
                  <th className="pb-3 pl-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/50 text-slate-300 font-light">
                {filteredAndSorted.map((resume) => {
                  const score = getATSScore(resume.id);
                  const isDeleting = deletingId === resume.id;
                  const isDuplicating = duplicatingId === resume.id;

                  return (
                    <tr key={resume.id} className="hover:bg-slate-900/10 transition-colors">
                      <td className="py-3.5 pr-4 font-bold text-slate-200 max-w-[200px] truncate">
                        {resume.title}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold text-cyan-400 font-mono">{score}%</td>
                      <td className="py-3.5 px-4 text-slate-400 text-[10.5px]">{getTemplateName(resume.template_id)}</td>
                      <td className="py-3.5 px-4 text-slate-500 text-[10.5px]">{formatDate(resume.updated_at)}</td>
                      <td className="py-3.5 pl-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={isDuplicating}
                            onClick={() => onDuplicate(resume.id)}
                            className="p-1 rounded hover:bg-slate-900 text-slate-400 hover:text-slate-100 disabled:opacity-40"
                          >
                            {isDuplicating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => onDelete(resume.id)}
                            className="p-1 rounded hover:bg-rose-950/20 text-slate-500 hover:text-rose-400 disabled:opacity-40"
                          >
                            {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          </button>
                          <Link
                            href={`/builder/${resume.id}`}
                            className="px-2.5 py-1 text-[10px] bg-slate-900 hover:bg-slate-800 text-slate-200 rounded-md border border-slate-800"
                          >
                            Edit
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
