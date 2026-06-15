'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Trophy, Zap, Activity, Award } from 'lucide-react';
import { scaleInVariants } from './dashboard-animation-utils';

interface HeroSectionProps {
  displayName: string;
}

export function HeroSection({ displayName }: HeroSectionProps) {
  return (
    <div className="space-y-6">
      {/* Welcome Banner Card */}
      <motion.div
        variants={scaleInVariants(0.1)}
        className="relative glass-hologram-premium rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row justify-between items-center gap-6 shadow-2xl overflow-hidden border border-slate-900"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none" />
        
        <div className="space-y-3.5 text-center lg:text-left relative z-10 max-w-2xl font-mono">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[9px] font-bold tracking-wider uppercase">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            AI Career OS Operational
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight uppercase">
            Welcome back, <span className="bg-gradient-to-r from-indigo-400 via-cyan-400 to-pink-400 bg-clip-text text-transparent">{displayName}</span> 👋
          </h2>
          <p className="text-slate-400 text-xxs sm:text-xs leading-relaxed font-light">
            Analyze skill gaps, track active application workflows, and compile documents matching ATS schemas. Your personal Jarvis assistant is ready.
          </p>
        </div>

        {/* Diagnostic parameters grid */}
        <div className="grid grid-cols-2 gap-4 shrink-0 w-full lg:w-auto relative z-10 font-mono">
          {/* Profile completion gauge */}
          <div className="p-3 bg-slate-950/50 border border-slate-900 rounded-2xl flex items-center gap-3">
            <div className="relative w-10 h-10 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="16" className="stroke-slate-900" strokeWidth="3.5" fill="none" />
                <circle cx="18" cy="18" r="16" className="stroke-indigo-500" strokeWidth="3.5" fill="none" strokeDasharray="100" strokeDashoffset="15" strokeLinecap="round" />
              </svg>
              <span className="absolute text-[9px] font-bold text-white">85%</span>
            </div>
            <div>
              <span className="text-[8px] text-slate-500 uppercase block tracking-wider">Profile Status</span>
              <span className="text-[10px] font-bold text-slate-300">Optimization Met</span>
            </div>
          </div>

          {/* Streak Counter */}
          <div className="p-3 bg-slate-950/50 border border-slate-900 rounded-2xl flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400">
              <Zap className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <span className="text-[8px] text-slate-500 uppercase block tracking-wider">Streak active</span>
              <span className="text-[10px] font-bold text-orange-400">12 Days Run</span>
            </div>
          </div>

          {/* Productivity metrics */}
          <div className="p-3 bg-slate-950/50 border border-slate-900 rounded-2xl flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[8px] text-slate-500 uppercase block tracking-wider">Productivity</span>
              <span className="text-[10px] font-bold text-emerald-400">92% Weekly</span>
            </div>
          </div>

          {/* Career Score */}
          <div className="p-3 bg-slate-950/50 border border-slate-900 rounded-2xl flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[8px] text-slate-500 uppercase block tracking-wider">Jarvis Score</span>
              <span className="text-[10px] font-bold text-cyan-400">750 / 990</span>
            </div>
          </div>
        </div>

      </motion.div>
    </div>
  );
}
