'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

// 1. Central AI Core Sphere with dynamic dual Orbit Rings
export function AICoreSphere() {
  return (
    <div className="relative w-48 h-48 sm:w-64 sm:h-64 flex items-center justify-center">
      {/* Outer Orbit Rings */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-0 border border-dashed border-indigo-500/30 rounded-full"
      />
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-6 border border-dotted border-cyan-400/40 rounded-full"
      />
      
      {/* Interactive Orbiting Satellites */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-0 pointer-events-none"
      >
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
      </motion.div>

      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: 12, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-6 pointer-events-none"
      >
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-pink-400 shadow-[0_0_8px_rgba(244,63,94,0.8)]" />
      </motion.div>

      {/* Central Pulsing Hologram Orb */}
      <motion.div
        animate={{
          scale: [0.93, 1.07, 0.93],
          opacity: [0.75, 0.95, 0.75],
        }}
        transition={{
          duration: 3,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className="w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-gradient-to-tr from-indigo-500/20 via-cyan-500/20 to-purple-500/25 border border-indigo-500/30 backdrop-blur-md flex items-center justify-center relative shadow-[0_0_40px_rgba(99,102,241,0.15)]"
      >
        {/* Core sphere reflections */}
        <div className="absolute inset-1.5 rounded-full bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
        
        {/* Inner SVG neural nodes */}
        <svg className="w-12 h-12 text-cyan-400 filter drop-shadow-[0_0_6px_rgba(34,211,238,0.6)]" viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <circle cx="12" cy="12" r="3" strokeWidth={1.5} />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5.5 5.5l2 2M16.5 16.5l2 2M5.5 16.5l2-2M16.5 7.5l2-2" strokeWidth={1.5} strokeLinecap="round" />
        </svg>
      </motion.div>
    </div>
  );
}

// 2. Circular ATS Score Indicator Gauge
export function ATSScoreGauge({ targetScore = 98 }) {
  const [score, setScore] = useState(0);

  useEffect(() => {
    let current = 0;
    const interval = setInterval(() => {
      if (current >= targetScore) {
        clearInterval(interval);
        setScore(targetScore);
        return;
      }
      current += 1;
      setScore(current);
    }, 12);
    return () => clearInterval(interval);
  }, [targetScore]);

  const strokeDashoffset = 220 - (220 * score) / 100;

  return (
    <div className="flex flex-col items-center justify-center p-4 bg-slate-950/45 border border-slate-900 rounded-2xl backdrop-blur-md relative overflow-hidden group hover:border-indigo-500/30 transition-all duration-300">
      <div className="relative w-24 h-24 flex items-center justify-center">
        {/* Circular path */}
        <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="35" className="stroke-slate-900" strokeWidth="6" fill="transparent" />
          <motion.circle
            cx="50"
            cy="50"
            r="35"
            className="stroke-cyan-400"
            strokeWidth="6"
            fill="transparent"
            strokeDasharray="220"
            style={{ strokeDashoffset }}
            strokeLinecap="round"
          />
        </svg>
        <span className="absolute text-lg font-bold text-slate-100 font-mono tracking-tighter">
          {score}%
        </span>
      </div>
      <div className="text-center mt-2.5">
        <h4 className="text-[10px] font-black tracking-widest text-slate-500 uppercase">ATS Rank Index</h4>
        <p className="text-[9px] text-emerald-400 font-medium mt-0.5">Optimized Target Met</p>
      </div>
    </div>
  );
}

// 3. Radar Skills Density Map
export function SkillRadarChart() {
  return (
    <div className="p-4 bg-slate-950/45 border border-slate-900 rounded-2xl backdrop-blur-md relative overflow-hidden hover:border-purple-500/30 transition-all duration-300">
      <div className="flex justify-between items-center mb-3">
        <span className="text-[9px] font-black tracking-widest text-slate-500 uppercase">Skill Density Radar</span>
        <span className="text-[9px] px-1.5 py-0.5 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-full font-bold">ACTIVE</span>
      </div>
      
      {/* SVG Skills Web */}
      <div className="w-full flex justify-center py-1">
        <svg className="w-28 h-28 text-slate-700" viewBox="0 0 100 100">
          {/* Grid lines */}
          <polygon points="50,5 93,30 93,80 50,95 7,80 7,30" fill="transparent" stroke="currentColor" strokeWidth="0.5" />
          <polygon points="50,23 80,40 80,73 50,83 20,73 20,40" fill="transparent" stroke="currentColor" strokeWidth="0.5" strokeDasharray="2 2" />
          <polygon points="50,40 65,50 65,66 50,71 35,66 35,50" fill="transparent" stroke="currentColor" strokeWidth="0.5" />
          
          {/* Axes */}
          <line x1="50" y1="50" x2="50" y2="5" stroke="currentColor" strokeWidth="0.5" />
          <line x1="50" y1="50" x2="93" y2="30" stroke="currentColor" strokeWidth="0.5" />
          <line x1="50" y1="50" x2="93" y2="80" stroke="currentColor" strokeWidth="0.5" />
          <line x1="50" y1="50" x2="50" y2="95" stroke="currentColor" strokeWidth="0.5" />
          <line x1="50" y1="50" x2="7" y2="80" stroke="currentColor" strokeWidth="0.5" />
          <line x1="50" y1="50" x2="7" y2="30" stroke="currentColor" strokeWidth="0.5" />

          {/* Filled Skill Polygon Area */}
          <polygon
            points="50,15 85,38 78,72 50,70 15,75 14,42"
            fill="rgba(168, 85, 247, 0.25)"
            stroke="rgba(168, 85, 247, 0.75)"
            strokeWidth="1.2"
          />
          
          {/* Active Nodes */}
          <circle cx="50" cy="15" r="2" fill="#a855f7" />
          <circle cx="85" cy="38" r="2" fill="#a855f7" />
          <circle cx="78" cy="72" r="2" fill="#a855f7" />
          <circle cx="50" cy="70" r="2" fill="#a855f7" />
          <circle cx="15" cy="75" r="2" fill="#a855f7" />
          <circle cx="14" cy="42" r="2" fill="#a855f7" />
        </svg>
      </div>
    </div>
  );
}

// 4. Keyword Match Density Matrix
export function KeywordMatchMatrix() {
  const matches = [
    { label: 'Next.js 16', val: 95, color: 'bg-cyan-500' },
    { label: 'Tailwind CSS', val: 90, color: 'bg-indigo-500' },
    { label: 'TypeScript', val: 88, color: 'bg-purple-500' },
    { label: 'REST APIs', val: 74, color: 'bg-pink-500' },
  ];

  return (
    <div className="p-4 bg-slate-950/45 border border-slate-900 rounded-2xl backdrop-blur-md hover:border-pink-500/30 transition-all duration-300">
      <div className="flex justify-between items-center mb-2.5">
        <span className="text-[9px] font-black tracking-widest text-slate-500 uppercase">Keyword Density Match</span>
        <span className="text-[9.5px] font-mono text-pink-400 font-bold">14 / 16 Hit</span>
      </div>

      <div className="space-y-2 font-mono">
        {matches.map((item, i) => (
          <div key={i} className="space-y-1">
            <div className="flex justify-between text-[8px] text-slate-400">
              <span className="font-light">{item.label}</span>
              <span className="font-bold">{item.val}% Matches</span>
            </div>
            <div className="w-full bg-slate-900 h-1 rounded overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${item.val}%` }}
                transition={{ duration: 1, delay: i * 0.1 }}
                className={`h-full ${item.color}`}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
