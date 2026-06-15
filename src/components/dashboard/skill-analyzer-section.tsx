'use client';

import React from 'react';
import { Brain, Cpu, ArrowUpRight, CheckSquare, Target } from 'lucide-react';
import { SkillRadarChart } from '@/components/landing/holographic-components';

export function SkillAnalyzerSection() {
  const gaps = [
    { name: 'TypeScript Configurations', level: 'Critical', rec: 'Configure tsconfig paths & strict compilers' },
    { name: 'STAR Quantifiable Metrics', level: 'High', rec: 'Append numbers, percentages, and dollars to experience bullets' },
    { name: 'Tailwind CSS v4 config', level: 'Medium', rec: 'Adopt inline theme directives' },
  ];

  return (
    <div className="space-y-6 font-mono select-none">
      
      {/* Header card */}
      <div className="glass-hologram-premium rounded-3xl p-6 shadow-2xl border border-slate-900">
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <Brain className="w-5 h-5 text-indigo-400" />
          AI Skill Analyzer & Map
        </h2>
        <p className="text-slate-400 text-xxs leading-relaxed mt-1">
          Extract skills from work experience telemetry, check keyword density matchings, and analyze capability gaps.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        
        {/* Left: Skill density maps */}
        <div className="md:col-span-8 p-6 bg-slate-950/45 border border-slate-900 rounded-2xl space-y-4 backdrop-blur-md">
          <h3 className="text-xs font-bold text-slate-100 uppercase tracking-wide flex items-center gap-2 border-b border-slate-900 pb-3">
            <Cpu className="w-4 h-4 text-cyan-400 animate-pulse" />
            Technical & Soft Skill Density Indicators
          </h3>

          <div className="space-y-4 pt-2">
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <span>Developer & Technical Skills (JS, React 19, Next.js)</span>
                <span className="text-cyan-400">85% Density</span>
              </div>
              <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                <div className="h-full bg-cyan-400 rounded-full" style={{ width: '85%' }} />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <span>Leadership & Project Strategy (Agile, Scrum, Teams)</span>
                <span className="text-indigo-400">55% Density</span>
              </div>
              <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                <div className="h-full bg-indigo-500 rounded-full" style={{ width: '55%' }} />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <span>Communication & Mentoring (Writings, Sales)</span>
                <span className="text-pink-400">40% Density</span>
              </div>
              <div className="h-2 rounded-full bg-slate-900 overflow-hidden">
                <div className="h-full bg-pink-500 rounded-full" style={{ width: '40%' }} />
              </div>
            </div>
          </div>

          {/* recommended learning path */}
          <div className="pt-4.5 border-t border-slate-900 space-y-2">
            <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">Suggested Learning Path</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3 bg-slate-950/70 border border-slate-900 rounded-xl flex items-center justify-between text-xxs text-slate-400 hover:text-white hover:border-indigo-500/20 transition-all cursor-pointer">
                <span>Modern React 19 Compiler configs</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-indigo-400" />
              </div>
              <div className="p-3 bg-slate-950/70 border border-slate-900 rounded-xl flex items-center justify-between text-xxs text-slate-400 hover:text-white hover:border-cyan-500/20 transition-all cursor-pointer">
                <span>Quantifiable Bullet formulation STAR</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-cyan-400" />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Radar Chart & Identified Gaps list */}
        <div className="md:col-span-4 space-y-6">
          {/* Radar chart visualization */}
          <SkillRadarChart />

          {/* Identified gaps list */}
          <div className="p-4 bg-slate-950/45 border border-slate-900 rounded-2xl space-y-3.5 backdrop-blur-md">
            <span className="text-[9px] font-black uppercase tracking-widest text-slate-500 block">Identified Resume Gaps</span>
            
            <div className="space-y-2.5">
              {gaps.map((gap, i) => (
                <div key={i} className="p-2.5 bg-slate-950/70 border border-slate-900 rounded-xl space-y-1 relative overflow-hidden">
                  <div className="flex justify-between items-center text-[9px] font-bold">
                    <span className="text-slate-200">{gap.name}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[8px] uppercase ${
                      gap.level === 'Critical' ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20' :
                      gap.level === 'High' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' :
                      'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                    }`}>
                      {gap.level}
                    </span>
                  </div>
                  <p className="text-[8.5px] text-slate-500 leading-tight font-light">{gap.rec}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
