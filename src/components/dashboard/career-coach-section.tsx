'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Brain, Star, CheckSquare, Target, Trophy, Award } from 'lucide-react';
import { fadeInUpVariants, scaleInVariants } from './dashboard-animation-utils';

export function CareerCoachSection() {
  const plans = [
    {
      day: 'Day 1 - 30: Foundation',
      title: 'ATS Schema Alignment',
      focus: 'Optimize STAR bullet counts, verify index densities, and resolve basic technical gaps.',
      progress: 85,
      tasks: ['Optimize 4 resume bullet descriptions', 'Perform skill gap analysis', 'Select ATS single-column template']
    },
    {
      day: 'Day 31 - 60: Traction',
      title: 'Target Application Tracking',
      focus: 'Draft tailored cover letters matching job queries and deploy job tracking cards.',
      progress: 40,
      tasks: ['Generate 3 cover letters', 'Align tracker stages', 'Add interview milestones']
    },
    {
      day: 'Day 61 - 90: Conversion',
      title: 'Offer Acquisition',
      focus: 'Verify matching parameters, practice mock interview diagnostics, and final negotiations.',
      progress: 10,
      tasks: ['Review analytics views count', 'Complete skill map updates', 'Acquire offer checkmarks']
    }
  ];

  return (
    <div className="space-y-6 font-mono select-none">
      
      {/* Overview stats header */}
      <div className="glass-hologram-premium rounded-3xl p-6 shadow-2xl border border-slate-900 flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="space-y-1.5 text-center md:text-left">
          <h2 className="text-lg font-bold text-white flex items-center gap-2 justify-center md:justify-start">
            <Brain className="w-5 h-5 text-indigo-400" />
            AI Career Coach Command Center
          </h2>
          <p className="text-slate-400 text-xxs leading-relaxed font-light">
            Formulate actionable roadmap targets, monitor milestone tasks, and score capability benchmarks.
          </p>
        </div>

        {/* Dynamic overall indicators */}
        <div className="flex gap-4 items-center shrink-0">
          <div className="p-3 bg-slate-950/50 border border-slate-900 rounded-2xl flex items-center gap-3">
            <div className="relative w-11 h-11 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" r="16" className="stroke-slate-900" strokeWidth="3.5" fill="none" />
                <circle cx="18" cy="18" r="16" className="stroke-cyan-400" strokeWidth="3.5" fill="none" strokeDasharray="100" strokeDashoffset="45" strokeLinecap="round" />
              </svg>
              <span className="absolute text-[8.5px] font-bold text-slate-100">55%</span>
            </div>
            <div>
              <span className="text-[8px] text-slate-500 uppercase block tracking-wider">Goal Progress</span>
              <span className="text-[10px] font-bold text-slate-350">On Schedule</span>
            </div>
          </div>
        </div>
      </div>

      {/* 30-60-90 Day Roadmap Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan, i) => (
          <motion.div
            key={i}
            variants={scaleInVariants(i * 0.08)}
            initial="hidden"
            animate="visible"
            className="p-5 bg-slate-950/45 border border-slate-900 hover:border-indigo-500/25 rounded-2xl space-y-4 group transition-all duration-300 backdrop-blur-md flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex justify-between items-start">
                <span className="text-[8.5px] font-bold px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 tracking-wider">
                  {plan.day}
                </span>
                <span className="text-[9.5px] font-bold text-cyan-400">{plan.progress}% Done</span>
              </div>

              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wide group-hover:text-indigo-400 transition-colors">
                  {plan.title}
                </h4>
                <p className="text-slate-450 text-[10px] leading-relaxed font-light">
                  {plan.focus}
                </p>
              </div>

              {/* Task list checkpoints */}
              <div className="pt-3 border-t border-slate-900/60 space-y-2">
                <span className="text-[8px] font-black tracking-wider text-slate-500 uppercase block">Milestones checklist</span>
                {plan.tasks.map((task, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-[9.5px] text-slate-400">
                    <CheckSquare className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${idx === 0 && plan.progress > 50 ? 'text-emerald-400' : 'text-slate-600'}`} />
                    <span className="leading-tight font-light">{task}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* progress line indicator at card bottom */}
            <div className="w-full bg-slate-900 h-1 rounded-full overflow-hidden mt-4">
              <div className="bg-gradient-to-r from-indigo-500 to-cyan-400 h-full rounded-full" style={{ width: `${plan.progress}%` }} />
            </div>
          </motion.div>
        ))}
      </div>

    </div>
  );
}
