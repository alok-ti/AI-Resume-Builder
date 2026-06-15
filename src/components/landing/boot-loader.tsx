'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Terminal, Cpu, Database, Cpu as AIOrb, ShieldCheck } from 'lucide-react';

interface BootLoaderProps {
  onComplete: () => void;
}

const bootLogs = [
  { text: 'SYS_CORE_INIT: Booting AI Operating System v4.8...', icon: <Cpu className="w-3.5 h-3.5 text-indigo-400" /> },
  { text: 'SEC_AUTH: Validating Supabase credentials protocols...', icon: <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> },
  { text: 'DB_LINK: Connecting index schema tables...', icon: <Database className="w-3.5 h-3.5 text-cyan-400" /> },
  { text: 'AI_COGNITIVE: Activating Gemini 2.5 Flash agents...', icon: <AIOrb className="w-3.5 h-3.5 text-pink-400" /> },
  { text: 'HOLO_NET: Establishing 3D parallax mesh layers...', icon: <Terminal className="w-3.5 h-3.5 text-amber-400" /> },
  { text: 'SYSTEM OPERATIONAL: Launching workspace...', icon: <Cpu className="w-3.5 h-3.5 text-indigo-400" /> },
];

export function BootLoader({ onComplete }: BootLoaderProps) {
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Detect accessibility setting for reduced motion
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) {
      setTimeout(() => {
        setReducedMotion(true);
        setProgress(100);
        setTimeout(onComplete, 150);
      }, 0);
    }
  }, [onComplete]);

  useEffect(() => {
    if (reducedMotion) return;

    // Fast loading progress timer
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(onComplete, 500); // Exits cleanly when complete
          return 100;
        }
        // Multi-stage increment speed
        const step = prev < 30 ? 4 : prev < 75 ? 8 : prev < 95 ? 3 : 1;
        const next = Math.min(prev + step, 100);
        
        // Match logs progress thresholds
        const stepIndex = Math.min(Math.floor((next / 100) * bootLogs.length), bootLogs.length - 1);
        setCurrentStep(stepIndex);
        
        return next;
      });
    }, 45);

    return () => clearInterval(interval);
  }, [onComplete, reducedMotion]);

  if (reducedMotion) return null;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.6, ease: 'easeInOut' } }}
      className="fixed inset-0 z-[9999] bg-[#020308] flex flex-col items-center justify-center p-6 select-none font-mono"
    >
      {/* Matrix scanner scanlines overlay */}
      <div className="absolute inset-0 bg-scanlines pointer-events-none opacity-[0.04]" />

      <div className="w-full max-w-lg space-y-8 relative">
        {/* Glowing Aurora background */}
        <div className="absolute -top-1/2 left-1/2 -translate-x-1/2 w-64 h-64 bg-indigo-500/10 rounded-full blur-[80px]" />

        {/* Floating Holographic Logo SVG */}
        <div className="flex flex-col items-center justify-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: [0.8, 1.05, 1], opacity: 1 }}
            transition={{ duration: 1.5, ease: 'easeOut' }}
            className="relative flex items-center justify-center w-24 h-24 mb-4"
          >
            {/* Spinning vector rings */}
            <div className="absolute inset-0 border-2 border-dashed border-indigo-500/20 rounded-full animate-[spin_12s_linear_infinite]" />
            <div className="absolute inset-2 border border-cyan-500/30 rounded-full animate-[spin_6s_linear_infinite_reverse]" />
            
            <svg
              className="w-12 h-12 text-indigo-400 filter drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
          </motion.div>
          
          <h2 className="text-sm font-black tracking-[0.25em] text-slate-100 uppercase text-center bg-gradient-to-r from-indigo-400 via-cyan-400 to-purple-400 bg-clip-text text-transparent">
            AI_WORKSPACE_OS v4.8
          </h2>
        </div>

        {/* Loader Terminal */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 backdrop-blur-md p-4 overflow-hidden relative shadow-2xl">
          <div className="flex items-center gap-1.5 border-b border-slate-900 pb-2.5 mb-3 text-[10px] text-slate-500">
            <span className="w-2 h-2 rounded-full bg-rose-500/50" />
            <span className="w-2 h-2 rounded-full bg-amber-500/50" />
            <span className="w-2 h-2 rounded-full bg-emerald-500/50" />
            <span className="ml-1.5 font-bold tracking-wider">BOOT_SEQUENCE_STREAM</span>
          </div>

          <div className="space-y-2 h-[130px] overflow-hidden text-xxs font-light">
            {bootLogs.slice(0, currentStep + 1).map((log, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.15 }}
                className="flex items-center gap-2 text-slate-400"
              >
                {log.icon}
                <span className="truncate">{log.text}</span>
              </motion.div>
            ))}
          </div>

          {/* Interactive loading bar */}
          <div className="mt-4 pt-3.5 border-t border-slate-900 flex items-center justify-between text-xs">
            <div className="w-full bg-slate-950 rounded-full h-1.5 border border-slate-900 overflow-hidden mr-4">
              <motion.div
                className="bg-gradient-to-r from-indigo-500 via-cyan-500 to-purple-500 h-full rounded-full"
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className="text-slate-100 font-bold shrink-0 font-mono w-8 text-right">
              {progress}%
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
