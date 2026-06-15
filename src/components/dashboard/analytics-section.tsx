'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { FolderOpen, Award, Trophy, Eye, Sparkles } from 'lucide-react';
import { scaleInVariants, staggerContainerVariants } from './dashboard-animation-utils';

interface AnalyticsSectionProps {
  metrics: {
    totalResumes: number;
    avgATS: number;
    jobApps: number;
    profileViews: number;
  };
}

export function AnalyticsSection({ metrics }: AnalyticsSectionProps) {
  return (
    <motion.section
      variants={staggerContainerVariants}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 font-mono select-none"
    >
      {/* Metric 1: Total Resumes */}
      <motion.div
        variants={scaleInVariants(0.05)}
        className="p-6 bg-slate-950/45 border border-slate-900 rounded-3xl space-y-4 hover:border-indigo-500/30 transition-all duration-300 relative overflow-hidden group backdrop-blur-md"
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/0 to-indigo-500/5 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
        <div className="flex justify-between items-center">
          <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">Total Draft Resumes</span>
          <div className="w-8 h-8 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 border border-indigo-500/20 group-hover:scale-105 transition-all">
            <FolderOpen className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline justify-between">
          <div>
            <h3 className="text-3xl font-black text-white">{metrics.totalResumes}</h3>
            <span className="text-[8px] text-slate-500 flex items-center gap-1 mt-1 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" /> Active Workspace
            </span>
          </div>
          {/* Spark graph vector */}
          <svg className="h-6 w-16 text-indigo-500/60" viewBox="0 0 100 30" fill="none">
            <path d="M0 25C15 25 30 10 45 15C60 20 75 5 90 2C100 2 100 2 100 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      </motion.div>

      {/* Metric 2: Average ATS Match Rating */}
      <motion.div
        variants={scaleInVariants(0.1)}
        className="p-6 bg-slate-950/45 border border-slate-900 rounded-3xl space-y-4 hover:border-cyan-500/30 transition-all duration-300 relative overflow-hidden group backdrop-blur-md"
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500/0 to-cyan-500/5 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
        <div className="flex justify-between items-center">
          <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">Avg Match Rate</span>
          <div className="w-8 h-8 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400 border border-cyan-500/20 group-hover:scale-105 transition-all">
            <Award className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline justify-between">
          <div>
            <h3 className="text-3xl font-black text-white">{metrics.avgATS}%</h3>
            <span className="text-[8.5px] text-cyan-400 flex items-center gap-1 mt-1 uppercase tracking-wider font-bold">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" /> Optimizer Target
            </span>
          </div>
          <svg className="h-6 w-16 text-cyan-500/60" viewBox="0 0 100 30" fill="none">
            <path d="M0 20C15 15 30 25 45 12C60 5 75 18 90 5C100 2 100 2 100 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      </motion.div>

      {/* Metric 3: Application Tracker */}
      <motion.div
        variants={scaleInVariants(0.15)}
        className="p-6 bg-slate-950/45 border border-slate-900 rounded-3xl space-y-4 hover:border-purple-500/30 transition-all duration-300 relative overflow-hidden group backdrop-blur-md"
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-purple-500/0 to-purple-500/5 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
        <div className="flex justify-between items-center">
          <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">Job Applications</span>
          <div className="w-8 h-8 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400 border border-purple-500/20 group-hover:scale-105 transition-all">
            <Trophy className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline justify-between">
          <div>
            <h3 className="text-3xl font-black text-white">{metrics.jobApps}</h3>
            <span className="text-[8px] text-slate-500 flex items-center gap-1 mt-1 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-500" /> Active Tracking
            </span>
          </div>
          <svg className="h-6 w-16 text-purple-500/60" viewBox="0 0 100 30" fill="none">
            <path d="M0 10C20 10 40 30 60 12C70 8 85 20 100 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      </motion.div>

      {/* Metric 4: Document Views */}
      <motion.div
        variants={scaleInVariants(0.2)}
        className="p-6 bg-slate-950/45 border border-slate-900 rounded-3xl space-y-4 hover:border-pink-500/30 transition-all duration-300 relative overflow-hidden group backdrop-blur-md"
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-pink-500/0 to-pink-500/5 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
        <div className="flex justify-between items-center">
          <span className="text-[9px] font-black uppercase tracking-widest text-slate-500">Document Access Views</span>
          <div className="w-8 h-8 rounded-xl bg-pink-500/10 flex items-center justify-center text-pink-400 border border-pink-500/20 group-hover:scale-105 transition-all">
            <Eye className="w-4 h-4" />
          </div>
        </div>
        <div className="flex items-baseline justify-between">
          <div>
            <h3 className="text-3xl font-black text-white">{metrics.profileViews}</h3>
            <span className="text-[8px] text-slate-500 flex items-center gap-1 mt-1 uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-pink-500" /> Cumulative Views
            </span>
          </div>
          <svg className="h-6 w-16 text-pink-500/60" viewBox="0 0 100 30" fill="none">
            <path d="M0 25C10 20 30 2 50 15C70 25 80 5 100 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      </motion.div>
    </motion.section>
  );
}
