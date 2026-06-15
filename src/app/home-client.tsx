'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion';
import { 
  Sparkles, Brain, ArrowRight, Sliders, 
  Volume2, VolumeX, Keyboard, Menu, X, 
  Cpu, Award, Star, Play, RefreshCw, BarChart2, Terminal,
  ChevronDown, User
} from 'lucide-react';

// Reusable modules
import { BootLoader } from '@/components/landing/boot-loader';
import { ParticleEngine } from '@/components/landing/particle-engine';
import { CursorSystem } from '@/components/landing/cursor-system';
import { CommandCenter } from '@/components/landing/command-center';
import { AICoreSphere, ATSScoreGauge, SkillRadarChart, KeywordMatchMatrix } from '@/components/landing/holographic-components';
import { fadeInUpVariants, scaleInVariants, staggerContainerVariants } from '@/components/landing/animation-utils';

interface HomeClientProps {
  user: any;
}

export function HomeClient({ user }: HomeClientProps) {
  const [booting, setBooting] = useState(true);
  const [theme, setTheme] = useState<'space-dark' | 'vision-light' | 'neon-cyber' | 'midnight-purple'>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('hologram-theme') as any) || 'space-dark';
    }
    return 'space-dark';
  });
  const [commandCenterOpen, setCommandCenterOpen] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [timeOfDayAurora, setTimeOfDayAurora] = useState<string>('from-indigo-950/30 to-purple-950/20');
  const [activeTab, setActiveTab] = useState<'product' | 'templates' | 'ai-tools' | 'pricing'>('product');
  const [activeTour, setActiveTour] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  // Audio Context Ref
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const lfoRef = useRef<OscillatorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  // Playground States
  const [playgroundLogs, setPlaygroundLogs] = useState<string[]>([
    'SYSTEM: Waiting for input telemetry...',
  ]);
  const [playgroundScore, setPlaygroundScore] = useState(65);
  const [isTyping, setIsTyping] = useState(false);

  // Scroll storytelling
  const { scrollYProgress } = useScroll();

  // Calculate dynamic aurora coordinates
  useEffect(() => {
    const hours = new Date().getHours();
    setTimeout(() => {
      if (hours >= 5 && hours < 12) {
        setTimeOfDayAurora('from-cyan-950/40 via-sky-950/20 to-amber-950/10'); // Morning
      } else if (hours >= 12 && hours < 18) {
        setTimeOfDayAurora('from-indigo-950/30 via-purple-950/20 to-rose-950/10'); // Afternoon
      } else {
        setTimeOfDayAurora('from-purple-950/40 via-indigo-950/35 to-slate-950/50'); // Night
      }
    }, 0);
  }, []);

  const changeTheme = (nextTheme: typeof theme) => {
    setTheme(nextTheme);
    localStorage.setItem('hologram-theme', nextTheme);
  };

  // Keyboard shortcut listener for CommandCenter (Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandCenterOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Web Audio Ambient Synthesizer
  const toggleAudio = () => {
    if (audioPlaying) {
      // Mute audio
      if (gainNodeRef.current) {
        gainNodeRef.current.gain.setTargetAtTime(0, audioCtxRef.current!.currentTime, 0.15);
      }
      setAudioPlaying(false);
    } else {
      // Play ambient sound
      try {
        if (!audioCtxRef.current) {
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          audioCtxRef.current = new AudioContextClass();
        }
        
        if (audioCtxRef.current.state === 'suspended') {
          audioCtxRef.current.resume();
        }

        // Low frequency breathing carrier
        const osc = audioCtxRef.current.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 73.42; // Low D node

        // Lowpass filter for smooth feeling
        const filter = audioCtxRef.current.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 160;

        // Slow Breathing LFO to modulate filter frequency
        const lfo = audioCtxRef.current.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.15; // Extremely slow breath

        const lfoGain = audioCtxRef.current.createGain();
        lfoGain.gain.value = 40;

        // Volume controller gain
        const gainNode = audioCtxRef.current.createGain();
        gainNode.gain.setValueAtTime(0, audioCtxRef.current.currentTime);
        gainNode.gain.setTargetAtTime(0.18, audioCtxRef.current.currentTime, 0.2);

        // Connections
        lfo.connect(lfoGain);
        lfoGain.connect(filter.frequency);
        osc.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(audioCtxRef.current.destination);

        // Start oscillators
        osc.start();
        lfo.start();

        oscRef.current = osc;
        lfoRef.current = lfo;
        gainNodeRef.current = gainNode;
      } catch (e) {
        console.error('Failed to init audio synth:', e);
      }
      setAudioPlaying(true);
    }
  };

  // Clean audio on unmount
  useEffect(() => {
    return () => {
      if (oscRef.current) oscRef.current.stop();
      if (lfoRef.current) lfoRef.current.stop();
      if (audioCtxRef.current) audioCtxRef.current.close();
    };
  }, []);

  // Interactive tour controls
  const handleStartTour = () => {
    setActiveTour(true);
    setTourStep(1);
  };

  // Playground Actions Simulation
  const handleSimulateOptimize = async (type: string) => {
    if (isTyping) return;
    setIsTyping(true);

    if (type === 'star') {
      setPlaygroundLogs((prev) => [
        ...prev,
        'USER: Optimize work experience bullet using STAR method...',
        'OS_CO-PILOT: Scanning text structural variables...',
      ]);
      await new Promise((r) => setTimeout(r, 800));
      setPlaygroundLogs((prev) => [
        ...prev,
        'OS_CO-PILOT: Detected weak impact verb. Suggesting STAR metrics...',
        'OS_CO-PILOT: Replacing "Led team to write react apps" with "Engineered 14+ scalable client interfaces using React 19, accelerating loading rates by 35%".',
      ]);
      setPlaygroundScore(88);
    } else if (type === 'skills') {
      setPlaygroundLogs((prev) => [
        ...prev,
        'USER: Scan resume skill gaps for senior frontend developer role...',
        'OS_CO-PILOT: Mapping keyword density against index metrics...',
      ]);
      await new Promise((r) => setTimeout(r, 800));
      setPlaygroundLogs((prev) => [
        ...prev,
        'OS_CO-PILOT: Gap found: Missing TypeScript configurations in projects.',
        'OS_CO-PILOT: Added 4 keyword matches. Updated score.',
      ]);
      setPlaygroundScore(95);
    } else if (type === 'ats') {
      setPlaygroundLogs((prev) => [
        ...prev,
        'USER: Optimize layout structure for applicant tracking databases...',
        'OS_CO-PILOT: Reformatting layout arrays. Removing double column wrappers...',
      ]);
      await new Promise((r) => setTimeout(r, 800));
      setPlaygroundLogs((prev) => [
        ...prev,
        'OS_CO-PILOT: Single-column standard structure generated.',
        'OS_CO-PILOT: Final target score operational.',
      ]);
      setPlaygroundScore(98);
    }
    setIsTyping(false);
  };

  // Parallax calculations
  const yHeader = useTransform(scrollYProgress, [0, 0.2], ['0px', '-10px']);

  // Class strings for active themes on the main wrapper
  const themeClassMap = {
    'space-dark': 'theme-space-dark bg-[#020308] text-slate-100',
    'vision-light': 'theme-vision-light bg-[#f1f5f9] text-slate-900',
    'neon-cyber': 'theme-neon-cyber bg-[#010204] text-emerald-100',
    'midnight-purple': 'theme-midnight-purple bg-[#080312] text-purple-100',
  };

  const currentThemeClass = themeClassMap[theme];

  return (
    <div className={`relative min-h-screen transition-colors duration-500 overflow-x-hidden ${currentThemeClass}`}>
      
      {/* 1. Startup Loader Sequence */}
      <AnimatePresence>
        {booting && <BootLoader onComplete={() => setBooting(false)} />}
      </AnimatePresence>

      {!booting && (
        <div className="relative w-full min-h-screen flex flex-col justify-between">
          
          {/* 2. Global Particle Background Engine */}
          <ParticleEngine theme={theme} />

          {/* 3. Global Cursor Pointer System */}
          <CursorSystem theme={theme} />

          {/* 4. Global CommandCenter Overlay (Ctrl+K) */}
          <CommandCenter
            isOpen={commandCenterOpen}
            onClose={() => setCommandCenterOpen(false)}
            theme={theme}
            onThemeChange={changeTheme}
            user={user}
            onStartTour={handleStartTour}
          />

          {/* 5. Custom Dynamic Ambient Aura Grid */}
          <div className={`absolute top-0 right-0 w-[55vw] h-[55vh] bg-gradient-to-b ${timeOfDayAurora} rounded-full blur-[110px] pointer-events-none opacity-[0.22] z-[1]`} />
          <div className="absolute inset-0 bg-grid-cyber pointer-events-none opacity-[0.06] z-[1]" />

          {/* 6. Sticky Floating Glassmorphic Navbar */}
          <motion.header
            style={{ y: yHeader }}
            className="sticky top-0 z-50 w-full px-4 pt-4 select-none"
          >
            <div className="max-w-7xl mx-auto rounded-2xl glass-hologram-premium border-white/5 dark:border-white/5 py-3 px-4 sm:px-6 flex items-center justify-between">
              
              {/* Logo / Branding */}
              <Link href="/" className="flex items-center gap-2.5 font-bold text-base tracking-tight cursor-pointer" data-magnetic="true">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-650 flex items-center justify-center text-white relative shadow-lg">
                  <Sparkles className="w-4 h-4 animate-pulse" />
                </div>
                <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-cyan-400 bg-clip-text text-transparent uppercase font-black tracking-widest text-[11px] sm:text-xs">
                  AI Resume Builder
                </span>
              </Link>

              {/* Central Nav Links - Desktop */}
              <nav className="hidden md:flex items-center gap-1.5 font-mono text-[10.5px] uppercase font-bold text-slate-400">
                <button
                  type="button"
                  onClick={() => {
                    const target = document.getElementById('features-section');
                    target?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-3 py-1.5 rounded-lg transition-colors hover:text-slate-100 hover:bg-slate-900/30 cursor-pointer"
                >
                  Features
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = document.getElementById('templates-section');
                    target?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-3 py-1.5 rounded-lg transition-colors hover:text-slate-100 hover:bg-slate-900/30 cursor-pointer"
                >
                  Templates
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = document.getElementById('ai-tools-section');
                    target?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-3 py-1.5 rounded-lg transition-colors hover:text-slate-100 hover:bg-slate-900/30 cursor-pointer"
                >
                  AI Tools
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = document.getElementById('pricing-section');
                    target?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-3 py-1.5 rounded-lg transition-colors hover:text-slate-100 hover:bg-slate-900/30 cursor-pointer"
                >
                  Pricing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = document.getElementById('footer-section');
                    target?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-3 py-1.5 rounded-lg transition-colors hover:text-slate-100 hover:bg-slate-900/30 cursor-pointer"
                >
                  Resources
                </button>
              </nav>

              {/* Action Utilities */}
              <div className="flex items-center gap-3">
                {/* Audio Synth Loop Controller */}
                <button
                  type="button"
                  onClick={toggleAudio}
                  className="p-1.5 rounded-lg border border-slate-800 bg-slate-950/40 text-slate-400 hover:text-slate-100 cursor-pointer"
                  title="Toggle Ambient Audio Synth"
                >
                  {audioPlaying ? <Volume2 className="w-3.5 h-3.5 text-cyan-400 animate-pulse" /> : <VolumeX className="w-3.5 h-3.5" />}
                </button>

                {/* CommandCenter trigger */}
                <button
                  type="button"
                  onClick={() => setCommandCenterOpen(true)}
                  className="p-1.5 rounded-lg border border-slate-800 bg-slate-950/40 text-slate-400 hover:text-slate-100 cursor-pointer"
                  title="Open Command Center"
                >
                  <Keyboard className="w-3.5 h-3.5" />
                </button>

                {/* Theme engine selector */}
                <div className="relative group">
                  <button
                    type="button"
                    className="p-1.5 rounded-lg border border-slate-800 bg-slate-950/40 text-slate-400 hover:text-slate-100 cursor-pointer flex items-center gap-1"
                    title="Change Hologram Theme"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                  </button>
                  <div className="absolute right-0 mt-2.5 w-36 py-1.5 rounded-xl bg-slate-950/90 border border-slate-800/80 backdrop-blur-md opacity-0 scale-95 translate-y-2 pointer-events-none group-hover:opacity-100 group-hover:scale-100 group-hover:translate-y-0 group-hover:pointer-events-auto transition-all duration-200 z-[99]">
                    <button
                      type="button"
                      onClick={() => changeTheme('space-dark')}
                      className={`w-full text-left px-3.5 py-1 text-xxs font-mono ${theme === 'space-dark' ? 'text-indigo-400' : 'text-slate-400 hover:text-slate-100'}`}
                    >
                      Space Dark
                    </button>
                    <button
                      type="button"
                      onClick={() => changeTheme('vision-light')}
                      className={`w-full text-left px-3.5 py-1 text-xxs font-mono ${theme === 'vision-light' ? 'text-indigo-600' : 'text-slate-400 hover:text-slate-900'}`}
                    >
                      Vision Light
                    </button>
                    <button
                      type="button"
                      onClick={() => changeTheme('neon-cyber')}
                      className={`w-full text-left px-3.5 py-1 text-xxs font-mono ${theme === 'neon-cyber' ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-100'}`}
                    >
                      Neon Cyber
                    </button>
                    <button
                      type="button"
                      onClick={() => changeTheme('midnight-purple')}
                      className={`w-full text-left px-3.5 py-1 text-xxs font-mono ${theme === 'midnight-purple' ? 'text-purple-400' : 'text-slate-400 hover:text-slate-100'}`}
                    >
                      Midnight Purple
                    </button>
                  </div>
                </div>

                {/* Redirect Controls */}
                {user ? (
                  <>
                    <Link
                      href="/dashboard"
                      className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg hover:opacity-90 shadow-md transition-all cursor-pointer h-[30px]"
                    >
                      Dashboard
                    </Link>
                    
                    <div className="relative group">
                      <button
                        type="button"
                        className="flex items-center gap-1 px-2.5 rounded-lg border border-slate-800 bg-slate-950/40 text-slate-400 hover:text-slate-100 cursor-pointer text-[10px] font-bold h-[30px]"
                      >
                        <User className="w-3.5 h-3.5 text-indigo-400" />
                        <span className="hidden sm:inline truncate max-w-[80px]">
                          {user.email?.split('@')[0]}
                        </span>
                        <ChevronDown className="w-3 h-3 text-slate-500" />
                      </button>
                      <div className="absolute right-0 mt-2 w-44 py-1.5 rounded-xl bg-slate-950/95 border border-slate-850 backdrop-blur-md opacity-0 scale-95 translate-y-2 pointer-events-none group-hover:opacity-100 group-hover:scale-100 group-hover:translate-y-0 group-hover:pointer-events-auto transition-all duration-200 z-[99] font-mono text-[9.5px]">
                        <div className="px-3.5 py-1.5 border-b border-slate-900 text-slate-500 truncate">
                          {user.email}
                        </div>
                        <Link
                          href="/dashboard"
                          className="w-full text-left px-3.5 py-2 hover:bg-slate-900 text-slate-350 hover:text-white block"
                        >
                          Overview Dashboard
                        </Link>
                        <Link
                          href="/dashboard?tab=settings"
                          className="w-full text-left px-3.5 py-2 hover:bg-slate-900 text-slate-350 hover:text-white block"
                        >
                          Profile Settings
                        </Link>
                        <button
                          type="button"
                          onClick={async () => {
                            const { logout } = await import('@/app/auth/actions');
                            await logout();
                          }}
                          className="w-full text-left px-3.5 py-2 hover:bg-rose-950/20 text-rose-400 hover:text-rose-350 border-t border-slate-900 block cursor-pointer"
                        >
                          Sign Out
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      className="hidden sm:inline-block text-[10.5px] font-bold text-slate-400 hover:text-slate-100 px-2.5 py-1.5 cursor-pointer"
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/signup"
                      className="flex items-center gap-1 px-3.5 py-1.5 text-[10px] font-bold text-slate-100 bg-slate-900 border border-slate-800 hover:bg-slate-800/80 rounded-lg transition-all cursor-pointer"
                    >
                      Create Account
                    </Link>
                  </>
                )}

                {/* Mobile Menu Toggle */}
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="md:hidden p-1.5 rounded-lg border border-slate-800 bg-slate-950/40 text-slate-400 hover:text-slate-100 cursor-pointer"
                >
                  <Menu className="w-3.5 h-3.5" />
                </button>
              </div>

            </div>
          </motion.header>

          {/* Mobile Navigation Drawer */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, x: '100%' }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: '100%' }}
                className="fixed inset-y-0 right-0 z-[999] w-72 bg-[#020308]/95 border-l border-slate-900 p-6 flex flex-col justify-between font-mono"
              >
                <div className="space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-slate-900">
                    <span className="text-xs font-bold text-slate-100">SYSTEM MENU</span>
                    <button
                      type="button"
                      onClick={() => setMobileMenuOpen(false)}
                      className="p-1.5 rounded-lg border border-slate-800 text-slate-400 hover:text-slate-100"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  
                  <nav className="flex flex-col gap-3.5">
                    <button
                      type="button"
                      onClick={() => {
                        const target = document.getElementById('features-section');
                        target?.scrollIntoView({ behavior: 'smooth' });
                        setMobileMenuOpen(false);
                      }}
                      className="w-full text-left text-xs py-2 border-b border-slate-950 hover:text-indigo-400 cursor-pointer"
                    >
                      Features
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = document.getElementById('templates-section');
                        target?.scrollIntoView({ behavior: 'smooth' });
                        setMobileMenuOpen(false);
                      }}
                      className="w-full text-left text-xs py-2 border-b border-slate-950 hover:text-indigo-400 cursor-pointer"
                    >
                      Templates
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = document.getElementById('ai-tools-section');
                        target?.scrollIntoView({ behavior: 'smooth' });
                        setMobileMenuOpen(false);
                      }}
                      className="w-full text-left text-xs py-2 border-b border-slate-950 hover:text-indigo-400 cursor-pointer"
                    >
                      AI Tools
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = document.getElementById('pricing-section');
                        target?.scrollIntoView({ behavior: 'smooth' });
                        setMobileMenuOpen(false);
                      }}
                      className="w-full text-left text-xs py-2 border-b border-slate-950 hover:text-indigo-400 cursor-pointer"
                    >
                      Pricing
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = document.getElementById('footer-section');
                        target?.scrollIntoView({ behavior: 'smooth' });
                        setMobileMenuOpen(false);
                      }}
                      className="w-full text-left text-xs py-2 border-b border-slate-950 hover:text-indigo-400 cursor-pointer"
                    >
                      Resources
                    </button>
                  </nav>
                </div>

                <div className="space-y-4 pt-6 border-t border-slate-900">
                  <Link
                    href={user ? "/dashboard" : "/login"}
                    className="w-full py-2.5 text-center text-xs font-bold bg-slate-900 border border-slate-800 text-slate-100 rounded-lg block"
                  >
                    {user ? "Dashboard" : "Login"}
                  </Link>
                  <Link
                    href="/signup"
                    className="w-full py-2.5 text-center text-xs font-bold bg-gradient-to-r from-indigo-500 to-cyan-500 text-white rounded-lg block"
                  >
                    Build Resume
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 7. Interactive Guided Tour Overlay */}
          <AnimatePresence>
            {activeTour && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="fixed bottom-6 right-6 z-[900] max-w-sm rounded-xl p-5 border border-indigo-500/30 bg-slate-950/90 backdrop-blur-md shadow-2xl font-mono"
              >
                <div className="flex justify-between items-start mb-2.5">
                  <span className="text-[10px] font-black tracking-widest text-indigo-400 uppercase">Interactive System Tour</span>
                  <button
                    type="button"
                    onClick={() => setActiveTour(false)}
                    className="text-slate-500 hover:text-slate-100"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                
                {tourStep === 1 && (
                  <div className="space-y-3">
                    <p className="text-[11px] leading-relaxed text-slate-300">
                      Welcome to <strong className="text-white">AI Resume Builder</strong>. Press <kbd className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-white">Ctrl + K</kbd> anywhere on this page to toggle the Command Center dialog overlay.
                    </p>
                    <button
                      type="button"
                      onClick={() => setTourStep(2)}
                      className="flex items-center gap-1 text-[10px] font-bold text-cyan-400 hover:underline ml-auto"
                    >
                      Next Step <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {tourStep === 2 && (
                  <div className="space-y-3">
                    <p className="text-[11px] leading-relaxed text-slate-300">
                      The background neural streams, particle networks, and 3D card perspective tilt filters automatically throttle to adjust to low-end devices to maintain a clean 60 FPS.
                    </p>
                    <div className="flex justify-between items-center pt-2">
                      <button
                        type="button"
                        onClick={() => setTourStep(1)}
                        className="text-[10px] text-slate-500 hover:text-slate-300"
                      >
                        Back
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTour(false)}
                        className="px-3 py-1 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/20 rounded-lg text-[10px] font-bold"
                      >
                        Complete Tour
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Main Hero & Content Flow */}
          <main className="flex-grow">
            
            {/* HERO SECTION */}
            <section className="relative pt-24 pb-20 md:py-32 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto z-10">
              <motion.div
                variants={staggerContainerVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center"
              >
                
                {/* Hero Left Content Column */}
                <div className="lg:col-span-6 space-y-6 text-center lg:text-left select-none">
                  
                  {/* Glowing badges */}
                  <motion.div
                    variants={fadeInUpVariants(0.15)}
                    className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-full text-indigo-400 text-[9.5px] font-mono font-bold tracking-wider"
                  >
                    <Sparkles className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '4s' }} />
                    ATS OPTIMIZED_SYSTEM ENGINE ACTIVE
                  </motion.div>

                  {/* Headline */}
                  <motion.h1
                    variants={fadeInUpVariants(0.25)}
                    className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-none uppercase font-mono"
                  >
                    Build Resumes <br />
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-cyan-400 to-pink-400">
                      That Get You Hired.
                    </span>
                  </motion.h1>

                  {/* Subtitle */}
                  <motion.p
                    variants={fadeInUpVariants(0.35)}
                    className="text-slate-400 text-xs sm:text-sm max-w-xl mx-auto lg:mx-0 leading-relaxed font-light font-mono"
                  >
                    Create ATS-friendly resumes, optimize your skills, and accelerate your career using AI. Leverage STAR layout guidelines, identify capability gaps, and download standard A4 PDFs instantly.
                  </motion.p>

                  {/* CTAs */}
                  <motion.div
                    variants={fadeInUpVariants(0.45)}
                    className="space-y-4 pt-3"
                  >
                    <div className="flex flex-col sm:flex-row justify-center lg:justify-start gap-4.5">
                      <Link
                        href={user ? "/dashboard" : "/signup"}
                        className="flex items-center justify-center gap-2 px-6 py-3.5 text-xs font-bold font-mono text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:opacity-95 rounded-xl shadow-lg transition-all cursor-pointer"
                        data-magnetic="true"
                      >
                        Create Resume
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          const target = document.getElementById('templates-section');
                          target?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="flex items-center justify-center gap-2 px-6 py-3.5 text-xs font-bold font-mono text-slate-300 bg-slate-900 border border-slate-800 hover:bg-slate-850 rounded-xl transition-all cursor-pointer"
                      >
                        Explore Templates
                      </button>
                    </div>

                    <div className="flex flex-wrap justify-center lg:justify-start gap-3 items-center font-mono text-[10.5px]">
                      {!user ? (
                        <>
                          <span className="text-slate-500">Already a user?</span>
                          <Link
                            href="/login"
                            className="text-indigo-400 hover:text-indigo-300 font-bold underline transition-colors"
                          >
                            Sign In
                          </Link>
                          <span className="text-slate-600">|</span>
                          <Link
                            href="/signup"
                            className="text-cyan-400 hover:text-cyan-300 font-bold underline transition-colors"
                          >
                            Create Account
                          </Link>
                        </>
                      ) : (
                        <Link
                          href="/dashboard"
                          className="inline-flex items-center gap-1.5 text-pink-400 hover:text-pink-300 font-bold transition-colors border border-pink-500/20 bg-pink-500/5 px-3.5 py-1.5 rounded-lg"
                        >
                          Go to Dashboard
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  </motion.div>

                  {/* Interactive Stats badges */}
                  <motion.div
                    variants={fadeInUpVariants(0.55)}
                    className="pt-6 border-t border-slate-900/50 flex flex-wrap gap-4 sm:gap-6 justify-center lg:justify-start font-mono text-[9px] uppercase tracking-wider text-slate-500"
                  >
                    <span className="flex items-center gap-1.5"><Cpu className="w-3.5 h-3.5 text-cyan-400" /> AI Powered</span>
                    <span className="flex items-center gap-1.5"><Award className="w-3.5 h-3.5 text-indigo-400" /> ATS Optimized</span>
                    <span className="flex items-center gap-1.5"><Star className="w-3.5 h-3.5 text-pink-400" /> 50K+ Active Users</span>
                  </motion.div>

                </div>

                {/* Hero Right Column: Massive 3D Parallax Scene */}
                <div className="lg:col-span-6 flex items-center justify-center relative">
                  
                  {/* Background laser aura grids */}
                  <div className="absolute inset-0 bg-radial-gradient-glow opacity-[0.05] pointer-events-none" />
                  
                  {/* The central rotating AI Core Sphere */}
                  <AICoreSphere />

                  {/* 3D Floating Dashboard Widget cards */}
                  <div className="absolute -top-10 -right-6 hidden sm:block">
                    <motion.div
                      variants={scaleInVariants(0.4)}
                      className="glass-hologram-premium p-4 rounded-xl border border-white/5"
                    >
                      <ATSScoreGauge targetScore={98} />
                    </motion.div>
                  </div>

                  <div className="absolute -bottom-10 -left-6 hidden sm:block">
                    <motion.div
                      variants={scaleInVariants(0.6)}
                      className="glass-hologram-premium p-4 rounded-xl border border-white/5"
                    >
                      <SkillRadarChart />
                    </motion.div>
                  </div>

                  <div className="absolute -bottom-14 -right-12 hidden sm:block">
                    <motion.div
                      variants={scaleInVariants(0.8)}
                      className="glass-hologram-premium p-4 rounded-xl border border-white/5"
                    >
                      <KeywordMatchMatrix />
                    </motion.div>
                  </div>

                </div>

              </motion.div>
            </section>

            {/* TRUST LOGO STRIP SECTION */}
            <section className="relative py-12 border-y border-slate-900/60 bg-slate-950/20 z-10 select-none overflow-hidden">
              <div className="max-w-7xl mx-auto px-4 text-center space-y-4">
                <span className="text-[9px] font-mono font-black uppercase tracking-[0.25em] text-slate-500">
                  TRUSTED BY PROFESSIONALS ACROSS LEADING ENTERPRISES
                </span>
                
                {/* Responsive grid mapping company SVGs */}
                <div className="grid grid-cols-2 md:grid-cols-6 gap-6 items-center justify-center max-w-4xl mx-auto pt-2">
                  {[
                    { name: 'Google', color: 'hover:text-red-400' },
                    { name: 'Microsoft', color: 'hover:text-blue-400' },
                    { name: 'Amazon', color: 'hover:text-amber-400' },
                    { name: 'Meta', color: 'hover:text-blue-500' },
                    { name: 'Airbnb', color: 'hover:text-rose-400' },
                    { name: 'Spotify', color: 'hover:text-emerald-400' },
                  ].map((company, i) => (
                    <motion.div
                      key={i}
                      whileHover={{ scale: 1.05 }}
                      className={`text-slate-500 transition-colors font-mono font-black text-sm tracking-wider ${company.color} cursor-pointer`}
                      title={company.name}
                    >
                      {company.name}
                    </motion.div>
                  ))}
                </div>
              </div>
            </section>

            {/* FEATURE SYSTEM CARDS GRID */}
            <section className="relative py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto z-10">
              <div className="text-center space-y-3 mb-16 select-none">
                <span className="text-[9px] font-mono font-black uppercase tracking-[0.2em] text-indigo-400">
                  INTELLIGENT SUITE CAPABILITIES
                </span>
                <h2 className="text-2xl sm:text-3xl font-black font-mono uppercase text-slate-100">
                  Engineered For Pass-Rate Impact
                </h2>
                <p className="text-slate-400 text-xs sm:text-sm max-w-xl mx-auto font-mono">
                  Everything you need to compile documents matching dynamic ATS criteria and candidate benchmarks.
                </p>
              </div>

              {/* 3-Column Responsive Grid Layout */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                
                {[
                  {
                    title: 'AI Resume Builder',
                    desc: 'Assemble optimized candidate bullet stacks utilizing situational STAR methodology layouts.',
                    icon: <Brain className="w-5 h-5 text-indigo-400" />,
                    glow: 'group-hover:border-indigo-500/30'
                  },
                  {
                    title: 'Smart Templates',
                    desc: 'Switch template layouts instantly inside client memory viewport without losing index data arrays.',
                    icon: <Sliders className="w-5 h-5 text-cyan-400" />,
                    glow: 'group-hover:border-cyan-500/30'
                  },
                  {
                    title: 'AI Content Assistant',
                    desc: 'Automatically proofread grammar structures and refine impact metrics via Gemini integrations.',
                    icon: <Sparkles className="w-5 h-5 text-pink-400" />,
                    glow: 'group-hover:border-pink-500/30'
                  },
                  {
                    title: 'Skill Analyzer',
                    desc: 'Scan job description requirements to index keyword gaps in technical skill segments.',
                    icon: <Cpu className="w-5 h-5 text-emerald-400" />,
                    glow: 'group-hover:border-emerald-500/30'
                  },
                  {
                    title: 'Job Match Analytics',
                    desc: 'Generate immediate ATS compatibility scores before submitting applications to databases.',
                    icon: <BarChart2 className="w-5 h-5 text-purple-400" />,
                    glow: 'group-hover:border-purple-500/30'
                  },
                  {
                    title: 'Cover Letter Generator',
                    desc: 'Formulate highly specific letters mapping custom career highlights to employer queries.',
                    icon: <Award className="w-5 h-5 text-amber-400" />,
                    glow: 'group-hover:border-amber-500/30'
                  }
                ].map((item, idx) => (
                  <motion.div
                    key={idx}
                    whileHover={{ y: -5, scale: 1.01 }}
                    className={`p-6 bg-slate-950/45 border border-slate-900 rounded-2xl space-y-4 group transition-all duration-300 relative overflow-hidden backdrop-blur-md cursor-pointer ${item.glow}`}
                  >
                    {/* Inner highlight vector spotlight */}
                    <div className="absolute inset-0 bg-gradient-to-tr from-white/0 to-white/5 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
                    
                    <div className="w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center">
                      {item.icon}
                    </div>

                    <h3 className="text-xs font-bold font-mono uppercase text-slate-100 group-hover:text-indigo-400 transition-colors">
                      {item.title}
                    </h3>
                    
                    <p className="text-slate-400 text-xxs leading-relaxed font-mono font-light">
                      {item.desc}
                    </p>
                  </motion.div>
                ))}

              </div>
            </section>

            {/* LIVE PLAYGROUND SIMULATOR TERMINAL */}
            <section className="relative py-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto z-10">
              <div className="text-center space-y-3 mb-10 select-none">
                <span className="text-[9px] font-mono font-black uppercase tracking-[0.2em] text-emerald-400">
                  CO-PILOT INTERACTIVE PLAYGROUND
                </span>
                <h2 className="text-2xl font-black font-mono uppercase text-slate-100">
                  Interactive Optimizer console
                </h2>
              </div>

              {/* Holographic simulated interface */}
              <div className="glass-hologram-premium rounded-2xl overflow-hidden border-emerald-500/10 shadow-2xl relative">
                {/* Screen frame scanline overlay */}
                <div className="absolute inset-0 bg-scanlines pointer-events-none opacity-[0.03]" />

                {/* Header bar controls */}
                <div className="px-4.5 py-3 border-b border-slate-900 flex items-center justify-between bg-slate-950/50">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-400">
                    <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                    <span>CO-PILOT_SIMULATOR_V1.1</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                    <span className="w-2.5 h-2.5 rounded-full bg-slate-800" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12">
                  {/* Left Column Controls */}
                  <div className="md:col-span-5 p-5 border-r border-slate-900 bg-slate-950/20 font-mono space-y-4">
                    <span className="text-[9px] font-black uppercase tracking-wider text-slate-500 block">Simulate Optimization Checks</span>
                    
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => handleSimulateOptimize('star')}
                        disabled={isTyping}
                        className="w-full text-left px-3 py-2 text-xxs border border-slate-900 bg-slate-950/40 text-slate-300 hover:text-slate-100 hover:border-indigo-500/20 rounded-xl transition-all flex items-center justify-between"
                      >
                        <span>STAR Bullet Correction</span>
                        <Play className="w-3 h-3 text-indigo-400" />
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => handleSimulateOptimize('skills')}
                        disabled={isTyping}
                        className="w-full text-left px-3 py-2 text-xxs border border-slate-900 bg-slate-950/40 text-slate-300 hover:text-slate-100 hover:border-emerald-500/20 rounded-xl transition-all flex items-center justify-between"
                      >
                        <span>Skill Density Gaps Scan</span>
                        <Play className="w-3 h-3 text-emerald-400" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSimulateOptimize('ats')}
                        disabled={isTyping}
                        className="w-full text-left px-3 py-2 text-xxs border border-slate-900 bg-slate-950/40 text-slate-300 hover:text-slate-100 hover:border-pink-500/20 rounded-xl transition-all flex items-center justify-between"
                      >
                        <span>Layout Formatting Repair</span>
                        <Play className="w-3 h-3 text-pink-400" />
                      </button>
                    </div>

                    <div className="pt-4 border-t border-slate-900 flex justify-between items-center">
                      <span className="text-[8.5px] text-slate-500">Auto-saved to Sandbox</span>
                      <button
                        type="button"
                        onClick={() => {
                          setPlaygroundLogs(['SYSTEM: Telemetry reset.']);
                          setPlaygroundScore(65);
                        }}
                        className="p-1 rounded text-slate-500 hover:text-slate-300"
                        title="Reset simulator"
                      >
                        <RefreshCw className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Right Column Terminal Output */}
                  <div className="md:col-span-7 p-5 bg-slate-950/60 font-mono flex flex-col justify-between min-h-[200px]">
                    <div className="space-y-2 text-xxs overflow-y-auto max-h-[160px] custom-scrollbar">
                      {playgroundLogs.map((log, idx) => (
                        <div key={idx} className={`leading-relaxed ${
                          log.startsWith('USER:') ? 'text-indigo-400 font-bold' :
                          log.startsWith('OS_CO-PILOT:') ? 'text-emerald-400' :
                          'text-slate-400 font-light'
                        }`}>
                          {log}
                        </div>
                      ))}
                      {isTyping && (
                        <div className="text-emerald-400 animate-pulse">OS_CO-PILOT: Processing...</div>
                      )}
                    </div>

                    <div className="pt-4.5 border-t border-slate-900 flex items-center justify-between">
                      <span className="text-[10px] text-slate-500 uppercase tracking-widest">ATS Match Index</span>
                      <span className={`text-xs font-bold font-mono tracking-tighter ${
                        playgroundScore < 70 ? 'text-rose-400' :
                        playgroundScore < 90 ? 'text-indigo-400' :
                        'text-emerald-400'
                      }`}>
                        {playgroundScore}% Matches
                      </span>
                    </div>
                  </div>
                </div>

              </div>
            </section>

            {/* TEMPLATES DISPLAY SECTION */}
            <section id="templates-section" className="relative py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto z-10">
              <div className="text-center space-y-3 mb-16 select-none">
                <span className="text-[9px] font-mono font-black uppercase tracking-[0.2em] text-pink-400">
                  STANDARD VISUAL MODELS
                </span>
                <h2 className="text-2xl sm:text-3xl font-black font-mono uppercase text-slate-100">
                  Precision Layout Models
                </h2>
                <p className="text-slate-400 text-xs sm:text-sm max-w-xl mx-auto font-mono">
                  Instantly switch templates while keeping resume content perfectly aligned and formatted.
                </p>
              </div>

              {/* 3D Previews Cards Row */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {[
                  { name: 'ATS Friendly', type: 'Single Column layout standard', color: 'from-cyan-500/10 to-blue-500/10' },
                  { name: 'Developer Grid', type: 'Dual highlight projects format', color: 'from-indigo-500/10 to-purple-500/10' },
                  { name: 'Executive Split', type: 'Corporate dark-sidebar segment', color: 'from-purple-500/10 to-pink-500/10' },
                  { name: 'Creative Accent', type: 'Modern styled color frameworks', color: 'from-pink-500/10 to-amber-500/10' },
                ].map((tmpl, i) => (
                  <motion.div
                    key={i}
                    whileHover={{ scale: 1.02, y: -4 }}
                    className="glass-hologram-premium rounded-xl p-5 border border-slate-900 overflow-hidden hover:border-slate-800 transition-all cursor-pointer space-y-4 group relative"
                  >
                    {/* Simulated visual thumbnail mockup */}
                    <div className={`w-full aspect-[4/5] bg-gradient-to-tr ${tmpl.color} rounded-lg p-3 flex flex-col justify-between border border-slate-900 group-hover:border-slate-800 transition-all`}>
                      <div className="space-y-1.5">
                        <span className="w-10 h-2 bg-white/20 rounded block" />
                        <span className="w-20 h-1.5 bg-white/10 rounded block" />
                        <span className="w-14 h-1.5 bg-white/10 rounded block" />
                      </div>
                      <div className="space-y-1">
                        <div className="w-full h-1 bg-white/10 rounded" />
                        <div className="w-[90%] h-1 bg-white/10 rounded" />
                        <div className="w-[85%] h-1 bg-white/10 rounded" />
                      </div>
                    </div>

                    <div className="font-mono space-y-1">
                      <h4 className="text-[11px] font-bold text-slate-100">{tmpl.name}</h4>
                      <p className="text-[9px] text-slate-500 font-light">{tmpl.type}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </section>

            {/* PRICING PLANS GRID */}
            <section className="relative py-24 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto z-10">
              <div className="text-center space-y-3 mb-16 select-none">
                <span className="text-[9px] font-mono font-black uppercase tracking-[0.2em] text-indigo-400">
                  SUBSCRIPTION ARCHITECTURE
                </span>
                <h2 className="text-2xl sm:text-3xl font-black font-mono uppercase text-slate-100">
                  Pricing Parameters
                </h2>
              </div>

              {/* pricing tier cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
                
                {/* Tier 1: Free */}
                <div className="glass-hologram-premium rounded-2xl p-6 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition-all font-mono">
                  <div className="space-y-4">
                    <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">Free Tier</span>
                    <h3 className="text-2xl font-black text-slate-100">$0</h3>
                    <p className="text-slate-400 text-xxs leading-relaxed font-light">Basic single-column format compilation limits.</p>
                    
                    <ul className="space-y-2 text-[10px] text-slate-400 pt-2 border-t border-slate-900 font-light">
                      <li className="flex items-center gap-2">✓ 1 Active Resume Draft</li>
                      <li className="flex items-center gap-2">✓ Client-side PDF Exports</li>
                      <li className="flex items-center gap-2">✓ Standard Section Templates</li>
                    </ul>
                  </div>
                  
                  <Link
                    href="/signup"
                    className="w-full py-2.5 text-center text-xxs font-bold bg-slate-900 border border-slate-850 hover:bg-slate-800 text-slate-100 rounded-xl mt-6 block"
                  >
                    Start Free
                  </Link>
                </div>

                {/* Tier 2: Pro - Highlighted */}
                <div className="glass-hologram-premium rounded-2xl p-6 border border-indigo-500/30 flex flex-col justify-between hover:border-indigo-500/50 transition-all font-mono relative shadow-[0_0_50px_rgba(99,102,241,0.1)] scale-[1.03]">
                  {/* Decorative glowing header badge */}
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 bg-gradient-to-r from-indigo-500 via-cyan-500 to-pink-500 text-white text-[8px] font-bold rounded-full tracking-widest uppercase">
                    RECOMMENDED_ENGINE
                  </span>

                  <div className="space-y-4">
                    <span className="text-[9px] font-black uppercase tracking-wider text-indigo-400">Professional Tier</span>
                    <h3 className="text-2xl font-black text-slate-100">$12<span className="text-xs text-slate-500 font-light">/mo</span></h3>
                    <p className="text-slate-400 text-xxs leading-relaxed font-light">Full-suite optimization triggers with unlimited AI generations.</p>
                    
                    <ul className="space-y-2 text-[10px] text-slate-300 pt-2 border-t border-slate-900 font-light">
                      <li className="flex items-center gap-2 text-cyan-400">✓ Unlimited Active Resumes</li>
                      <li className="flex items-center gap-2">✓ Dynamic STAR Co-Pilot AI</li>
                      <li className="flex items-center gap-2">✓ Custom Skill Density Map</li>
                      <li className="flex items-center gap-2">✓ Cover Letter Tailor Tool</li>
                    </ul>
                  </div>
                  
                  <Link
                    href="/signup"
                    className="w-full py-2.5 text-center text-xxs font-bold bg-gradient-to-r from-indigo-500 via-cyan-500 to-pink-500 text-white rounded-xl mt-6 block"
                  >
                    Go Professional
                  </Link>
                </div>

                {/* Tier 3: Enterprise */}
                <div className="glass-hologram-premium rounded-2xl p-6 border border-slate-900 flex flex-col justify-between hover:border-slate-800 transition-all font-mono">
                  <div className="space-y-4">
                    <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">Corporate Tier</span>
                    <h3 className="text-2xl font-black text-slate-100">Custom</h3>
                    <p className="text-slate-400 text-xxs leading-relaxed font-light">Custom database matching tools for recruiters.</p>
                    
                    <ul className="space-y-2 text-[10px] text-slate-400 pt-2 border-t border-slate-900 font-light">
                      <li className="flex items-center gap-2">✓ Recruiting ATS integrations</li>
                      <li className="flex items-center gap-2">✓ Dedicated Model training</li>
                      <li className="flex items-center gap-2">✓ API Webhook diagnostics</li>
                    </ul>
                  </div>
                  
                  <Link
                    href="/signup"
                    className="w-full py-2.5 text-center text-xxs font-bold bg-slate-900 border border-slate-850 hover:bg-slate-800 text-slate-100 rounded-xl mt-6 block"
                  >
                    Contact Sales
                  </Link>
                </div>

              </div>
            </section>

          </main>

          {/* 8. Premium Futuristic Footer */}
          <footer id="footer-section" className="border-t border-slate-900/60 bg-[#020308]/60 py-12 text-center text-xxs text-slate-500 relative z-10 select-none">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row justify-between items-center gap-6">
              
              <div className="flex flex-col items-center sm:items-start gap-1 font-mono">
                <span className="font-bold text-slate-300 tracking-wider">AI Resume Builder</span>
                <span className="text-[9px] font-light">Futuristic operating framework. Version 4.8.</span>
              </div>

              <div className="flex gap-6 font-mono font-bold text-slate-400">
                <Link href="/login" className="hover:text-indigo-400 transition-colors">Sign In</Link>
                <Link href="/signup" className="hover:text-indigo-400 transition-colors">Register</Link>
                <button
                  type="button"
                  onClick={() => setCommandCenterOpen(true)}
                  className="hover:text-indigo-400 transition-colors cursor-pointer"
                >
                  Actions Center
                </button>
              </div>

              <p className="font-mono font-light text-[9.5px]">
                © {new Date().getFullYear()} AI Resume Builder. Engineered in Next.js 16 & Tailwind.
              </p>

            </div>
          </footer>

        </div>
      )}

    </div>
  );
}
