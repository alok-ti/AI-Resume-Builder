'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { FilePlus, Edit3, Target, CheckCircle2, TrendingUp } from 'lucide-react';
import { fadeInUpVariants, staggerContainerVariants } from './dashboard-animation-utils';

export function ActivityTimelineSection() {
  const logs = [
    {
      time: '12 mins ago',
      title: 'ATS score optimization met',
      desc: 'ATS match ranking index increased from 65% to 98% in Developer Grid draft.',
      icon: <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />,
      border: 'border-emerald-500/30'
    },
    {
      time: '2 hours ago',
      title: 'Cover Letter compiled',
      desc: 'Formulated tailored application response matching Microsoft Senior Frontend requirements.',
      icon: <FilePlus className="w-3.5 h-3.5 text-cyan-400" />,
      border: 'border-cyan-500/30'
    },
    {
      time: 'Yesterday',
      title: 'Job Tracker stage transition',
      desc: 'Airbnb application index moved from "Applied" to "Interviewing". due date: June 20, 2026.',
      icon: <Target className="w-3.5 h-3.5 text-purple-400" />,
      border: 'border-purple-500/30'
    },
    {
      time: '4 days ago',
      title: 'General Information updated',
      desc: 'Contact phone links and Github profile indexes changed in Settings panel.',
      icon: <Edit3 className="w-3.5 h-3.5 text-amber-400" />,
      border: 'border-amber-500/30'
    },
  ];

  return (
    <div className="p-6 bg-slate-950/45 border border-slate-900 rounded-3xl backdrop-blur-md select-none font-mono">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-100 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          Operating Event Log Telemetry
        </h3>
        <span className="text-[8.5px] px-2 py-0.5 rounded-md bg-slate-900 border border-slate-850 text-slate-500 font-bold">
          4 EVENTS RECORDED
        </span>
      </div>

      <motion.div
        variants={staggerContainerVariants}
        initial="hidden"
        animate="visible"
        className="relative border-l border-slate-900/60 pl-6.5 ml-3 space-y-6"
      >
        {logs.map((item, idx) => (
          <motion.div
            key={idx}
            variants={fadeInUpVariants(idx * 0.05)}
            className="relative space-y-1"
          >
            {/* Pulsing indicator node icon */}
            <div className={`absolute -left-[37px] top-0.5 w-6.5 h-6.5 rounded-lg bg-slate-950 border flex items-center justify-center shrink-0 z-10 shadow-md ${item.border}`}>
              {item.icon}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-200">{item.title}</span>
              <span className="text-[8.5px] text-slate-550 font-light">— {item.time}</span>
            </div>

            <p className="text-slate-450 text-[10px] leading-relaxed font-light font-mono max-w-xl">
              {item.desc}
            </p>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
