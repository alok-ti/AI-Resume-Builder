'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Plus, UploadCloud, FileText, Sparkles, Loader2 } from 'lucide-react';
import { scaleInVariants } from './dashboard-animation-utils';

interface QuickActionsSectionProps {
  isCreating: boolean;
  onUploadClick: () => void;
  onCreateClick: () => void;
  onSwitchTab: (tabId: any) => void;
}

export function QuickActionsSection({
  isCreating,
  onUploadClick,
  onCreateClick,
  onSwitchTab,
}: QuickActionsSectionProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono select-none">
      
      {/* 1. Create Resume Draft */}
      <motion.button
        type="button"
        disabled={isCreating}
        onClick={onCreateClick}
        variants={scaleInVariants(0.05)}
        whileHover={{ y: -3, scale: 1.01 }}
        className="p-4 bg-gradient-to-r from-indigo-500 via-cyan-500 to-pink-500 text-white rounded-2xl flex items-center justify-between shadow-lg disabled:opacity-50 transition-all cursor-pointer group text-left border border-white/10"
        data-magnetic="true"
      >
        <div className="space-y-1">
          <span className="text-[10px] font-black uppercase tracking-widest text-white/80 block">Alloc Workspace</span>
          <span className="text-xs font-bold uppercase tracking-wider block">Create Resume</span>
        </div>
        <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center border border-white/20 shrink-0">
          {isCreating ? <Loader2 className="w-4.5 h-4.5 animate-spin" /> : <Plus className="w-4.5 h-4.5" />}
        </div>
      </motion.button>

      {/* 2. Upload Document */}
      <motion.button
        type="button"
        onClick={onUploadClick}
        variants={scaleInVariants(0.1)}
        whileHover={{ y: -3, scale: 1.01 }}
        className="p-4 bg-slate-950/45 border border-slate-900 hover:border-indigo-500/30 text-slate-300 hover:text-white rounded-2xl flex items-center justify-between shadow-md transition-all cursor-pointer group text-left backdrop-blur-md"
        data-magnetic="true"
      >
        <div className="space-y-1">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">Telemetry Import</span>
          <span className="text-xs font-bold uppercase tracking-wider block">Upload Resume</span>
        </div>
        <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-850 flex items-center justify-center shrink-0">
          <UploadCloud className="w-4.5 h-4.5 text-indigo-400 group-hover:animate-bounce" />
        </div>
      </motion.button>

      {/* 3. Generate Cover Letter */}
      <motion.button
        type="button"
        onClick={() => onSwitchTab('cover-letters')}
        variants={scaleInVariants(0.15)}
        whileHover={{ y: -3, scale: 1.01 }}
        className="p-4 bg-slate-950/45 border border-slate-900 hover:border-cyan-500/30 text-slate-300 hover:text-white rounded-2xl flex items-center justify-between shadow-md transition-all cursor-pointer group text-left backdrop-blur-md"
        data-magnetic="true"
      >
        <div className="space-y-1">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">AI Generator</span>
          <span className="text-xs font-bold uppercase tracking-wider block">Write Letter</span>
        </div>
        <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-850 flex items-center justify-center shrink-0">
          <FileText className="w-4.5 h-4.5 text-cyan-400" />
        </div>
      </motion.button>

      {/* 4. Start AI Review */}
      <motion.button
        type="button"
        onClick={() => onSwitchTab('ai-review')}
        variants={scaleInVariants(0.2)}
        whileHover={{ y: -3, scale: 1.01 }}
        className="p-4 bg-slate-950/45 border border-slate-900 hover:border-pink-500/30 text-slate-300 hover:text-white rounded-2xl flex items-center justify-between shadow-md transition-all cursor-pointer group text-left backdrop-blur-md"
        data-magnetic="true"
      >
        <div className="space-y-1">
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">Review Diagnostics</span>
          <span className="text-xs font-bold uppercase tracking-wider block">Launch Reviewer</span>
        </div>
        <div className="w-9 h-9 rounded-xl bg-slate-900 border border-slate-850 flex items-center justify-center shrink-0">
          <Sparkles className="w-4.5 h-4.5 text-pink-400 animate-pulse" />
        </div>
      </motion.button>

    </div>
  );
}
