'use client';

import React, { useState, useEffect, useRef, useTransition } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { login } from '@/app/auth/actions';
import { createClient } from '@/lib/supabase/client';
import { 
  Mail, Lock, Loader2, ArrowRight, Sparkles, Eye, EyeOff, 
  AlertCircle, CheckCircle2, Info, Accessibility, Terminal, 
  ArrowLeft, Monitor, HelpCircle, Check, Key, Shield, ShieldCheck,
  Search, Keyboard
} from 'lucide-react';
import { GithubIcon } from '@/components/shared/icons';

// Reusable components from landing section
import { ParticleEngine } from '@/components/landing/particle-engine';
import { CursorSystem } from '@/components/landing/cursor-system';
import { 
  AICoreSphere, 
  ATSScoreGauge, 
  SkillRadarChart, 
  KeywordMatchMatrix 
} from '@/components/landing/holographic-components';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Smart Form Experience States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [capsLockActive, setCapsLockActive] = useState(false);
  const [shakeCard, setShakeCard] = useState(false);
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);

  // Email format validation check
  const [isEmailValid, setIsEmailValid] = useState<boolean | null>(null);
  useEffect(() => {
    if (email === '') {
      setIsEmailValid(null);
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      setIsEmailValid(emailRegex.test(email));
    }
  }, [email]);

  // Forgot password screen triggers
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [forgotPasswordSent, setForgotPasswordSent] = useState(false);
  const [forgotPasswordPending, setForgotPasswordPending] = useState(false);

  // Theme & Accessibility States
  const [theme, setTheme] = useState<'space-dark' | 'vision-light' | 'neon-cyber' | 'midnight-purple' | 'high-contrast'>(() => {
    if (typeof window !== 'undefined') {
      const highContrast = localStorage.getItem('high-contrast') === 'true';
      if (highContrast) return 'high-contrast';
      return (localStorage.getItem('hologram-theme') as any) || 'space-dark';
    }
    return 'space-dark';
  });
  const [reducedMotion, setReducedMotion] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [showAccessMenu, setShowAccessMenu] = useState(false);

  // Time-of-day greeting & gradients
  const [timeGreeting, setTimeGreeting] = useState('Welcome Back');
  const [auroraGlow, setAuroraGlow] = useState('from-indigo-950/20 to-purple-950/10');

  // Provider Memory Storage
  const [lastProvider, setLastProvider] = useState<string | null>(null);

  // Command Palette open/close state
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdSearch, setCmdSearch] = useState('');
  const [cmdIndex, setCmdIndex] = useState(0);

  // References for interactive spotlight glow mapping
  const cardRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Check URL query parameters for error messages passed back
  useEffect(() => {
    const errorParam = searchParams.get('error');
    if (errorParam) {
      setError(decodeURIComponent(errorParam));
    }
  }, [searchParams]);

  // Sync state values on client mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedEmail = localStorage.getItem('remembered-email') || '';
      if (savedEmail) {
        setEmail(savedEmail);
        setRememberMe(true);
      }
      setLastProvider(localStorage.getItem('last-used-provider'));
      
      const savedReduced = localStorage.getItem('reduced-motion') === 'true';
      const savedContrast = localStorage.getItem('high-contrast') === 'true';
      setReducedMotion(savedReduced);
      setHighContrast(savedContrast);
      if (savedContrast) setTheme('high-contrast');

      // Sync OS preference variables
      const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (motionQuery.matches && !localStorage.getItem('reduced-motion')) {
        setReducedMotion(true);
      }
    }
  }, []);

  // Sync greetings based on time of day
  useEffect(() => {
    const hours = new Date().getHours();
    if (hours >= 5 && hours < 12) {
      setTimeGreeting('Good Morning');
      setAuroraGlow('from-cyan-950/30 via-sky-950/20 to-amber-950/10');
    } else if (hours >= 12 && hours < 18) {
      setTimeGreeting('Good Afternoon');
      setAuroraGlow('from-indigo-950/25 via-purple-950/20 to-rose-950/10');
    } else if (hours >= 18 && hours < 22) {
      setTimeGreeting('Good Evening');
      setAuroraGlow('from-purple-950/30 via-indigo-950/25 to-pink-950/15');
    } else {
      setTimeGreeting('Welcome Back');
      setAuroraGlow('from-purple-950/40 via-indigo-950/35 to-slate-950/50');
    }
  }, []);

  // Monitor Caps Lock toggles
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.getModifierState && e.getModifierState('CapsLock')) {
      setCapsLockActive(true);
    } else {
      setCapsLockActive(false);
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent) => {
    if (e.getModifierState && e.getModifierState('CapsLock')) {
      setCapsLockActive(true);
    } else {
      setCapsLockActive(false);
    }
  };

  // Keyboard shortcut listener for Ctrl+K Command Palette
  useEffect(() => {
    const handleGlobalKeys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen(prev => !prev);
      }
      if (e.key === 'Escape') {
        setCmdOpen(false);
        setShowAccessMenu(false);
      }
    };
    window.addEventListener('keydown', handleGlobalKeys);
    return () => window.removeEventListener('keydown', handleGlobalKeys);
  }, []);

  // Handle local state updates when theme modifies
  const changeTheme = (nextTheme: typeof theme) => {
    setTheme(nextTheme);
    if (nextTheme === 'high-contrast') {
      localStorage.setItem('high-contrast', 'true');
      setHighContrast(true);
    } else {
      localStorage.setItem('high-contrast', 'false');
      localStorage.setItem('hologram-theme', nextTheme);
      setHighContrast(false);
    }
  };

  const toggleReducedMotion = () => {
    const state = !reducedMotion;
    setReducedMotion(state);
    localStorage.setItem('reduced-motion', String(state));
  };

  // Email/Password login submit
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!isEmailValid) {
      setError('Please enter a valid email address.');
      setShakeCard(true);
      setTimeout(() => setShakeCard(false), 500);
      return;
    }

    if (rememberMe) {
      localStorage.setItem('remembered-email', email);
    } else {
      localStorage.removeItem('remembered-email');
    }

    const formData = new FormData();
    formData.append('email', email);
    formData.append('password', password);

    startTransition(async () => {
      const result = await login(formData);
      if (result?.error) {
        setError(result.error);
        setShakeCard(true);
        setTimeout(() => setShakeCard(false), 500);
      } else {
        // Successful login
        localStorage.setItem('last-used-provider', 'email');
        setShowSuccessScreen(true);
      }
    });
  }

  // Client side forgot password handler via browser Supabase client
  async function handleForgotPasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setForgotPasswordPending(true);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(forgotPasswordEmail)) {
      setError('Please enter a valid email address.');
      setForgotPasswordPending(false);
      return;
    }

    try {
      const supabase = createClient();
      const origin = window.location.origin;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(forgotPasswordEmail, {
        redirectTo: `${origin}/auth/callback?next=/dashboard?tab=settings`,
      });

      if (resetError) {
        setError(resetError.message);
      } else {
        setForgotPasswordSent(true);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to initiate password reset.');
    } finally {
      setForgotPasswordPending(false);
    }
  }

  // Social Auth Handler
  async function handleSocialLogin(provider: 'google' | 'github') {
    setError(null);
    try {
      const supabase = createClient();
      const origin = window.location.origin;
      
      localStorage.setItem('last-used-provider', provider);
      
      const { error: oAuthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${origin}/auth/callback`,
        },
      });

      if (oAuthError) {
        setError(oAuthError.message);
        setShakeCard(true);
        setTimeout(() => setShakeCard(false), 500);
      }
    } catch (err: any) {
      setError(err?.message || 'Social login initiation failed.');
    }
  }

  // Spotlight card mouse gradient placement values
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      cardRef.current.style.setProperty('--mouse-x', `${x}px`);
      cardRef.current.style.setProperty('--mouse-y', `${y}px`);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Left panel simulated ticker coaching updates
  const [coachFeed, setCoachFeed] = useState<string>('AI Coach: Optimizing layout compliance schemas...');
  useEffect(() => {
    const updates = [
      'AI Coach: Scan detected weak action verbs. Replaced with performance-oriented variables.',
      'AI Coach: Skill match benchmark matches 14 out of 16 targets.',
      'AI Coach: Layout adjusted to single-column standard for parser index compatibility.',
      'AI Coach: Remember to quantify results (e.g., "accelerated rates by 35%").',
      'AI Coach: Highlight tech stack details in projects to trigger search hooks.',
      'AI Coach: Resume structure compiles perfectly. Target score is 98%.'
    ];
    let counter = 0;
    const interval = setInterval(() => {
      counter = (counter + 1) % updates.length;
      setCoachFeed(updates[counter]);
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  // theme classes maps
  const themeClassMap = {
    'space-dark': 'theme-space-dark bg-[#020308] text-slate-100',
    'vision-light': 'theme-vision-light bg-[#f1f5f9] text-slate-900',
    'neon-cyber': 'theme-neon-cyber bg-[#010204] text-emerald-100',
    'midnight-purple': 'theme-midnight-purple bg-[#080312] text-purple-100',
    'high-contrast': 'theme-high-contrast bg-[#000000] text-white',
  };

  const currentThemeClass = themeClassMap[theme];

  // Command palette configuration items
  const cmdOptions = [
    { label: 'Login with Google', category: 'Auth', action: () => handleSocialLogin('google') },
    { label: 'Login with GitHub', category: 'Auth', action: () => handleSocialLogin('github') },
    { label: 'Create Account', category: 'Navigation', action: () => router.push('/signup') },
    { label: 'Forgot Password', category: 'Auth', action: () => { setShowForgotPassword(true); setCmdOpen(false); } },
    { label: 'Switch to Space Dark', category: 'Theme', action: () => changeTheme('space-dark') },
    { label: 'Switch to Vision Light', category: 'Theme', action: () => changeTheme('vision-light') },
    { label: 'Switch to Neon Cyber', category: 'Theme', action: () => changeTheme('neon-cyber') },
    { label: 'Switch to Midnight Purple', category: 'Theme', action: () => changeTheme('midnight-purple') },
    { label: 'Switch to High Contrast', category: 'Theme', action: () => changeTheme('high-contrast') },
    { label: 'Learn about AI Resume Builder', category: 'Information', action: () => alert('AI Resume Builder is a next-generation platform utilizing Gemini AI to build, scan, and optimize professional resumes with layout templates and ATS keyword mapping tools.') }
  ];

  const filteredCmdOptions = cmdOptions.filter(item => 
    item.label.toLowerCase().includes(cmdSearch.toLowerCase()) || 
    item.category.toLowerCase().includes(cmdSearch.toLowerCase())
  );

  useEffect(() => {
    setCmdIndex(0);
  }, [cmdSearch]);

  const handleCmdKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCmdIndex(prev => (prev + 1) % filteredCmdOptions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCmdIndex(prev => (prev - 1 + filteredCmdOptions.length) % filteredCmdOptions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredCmdOptions[cmdIndex]) {
        filteredCmdOptions[cmdIndex].action();
        setCmdOpen(false);
      }
    }
  };

  return (
    <div 
      ref={containerRef}
      className={`relative min-h-screen transition-colors duration-500 overflow-x-hidden flex flex-col justify-between font-sans ${currentThemeClass}`}
    >
      
      {/* Background Particles & Grid Glows */}
      {!highContrast && <ParticleEngine theme={theme === 'high-contrast' ? 'space-dark' : theme} />}
      {!highContrast && <CursorSystem theme={theme === 'high-contrast' ? 'space-dark' : theme} />}
      
      <div className={`absolute top-0 left-0 w-[50vw] h-[50vh] bg-gradient-to-b ${auroraGlow} rounded-full blur-[120px] pointer-events-none opacity-[0.25] z-[1]`} />
      <div className="absolute inset-0 bg-grid-cyber pointer-events-none opacity-[0.05] z-[1]" />

      {/* Welcome Screen Overlay */}
      <AnimatePresence>
        {showSuccessScreen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black/90 backdrop-blur-xl font-mono text-center px-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', damping: 20, stiffness: 150 }}
              className="space-y-6 max-w-md"
            >
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-3xl bg-gradient-premium shadow-lg shadow-indigo-550/20 animate-pulse">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-cyan-400 to-pink-400">
                Welcome to AI Resume Builder
              </h1>
              <div className="h-0.5 w-24 bg-gradient-premium mx-auto rounded-full" />
              <p className="text-slate-450 text-xs uppercase tracking-widest animate-pulse">
                Initializing your AI Career Operating System...
              </p>
              <Loader2 className="w-6 h-6 animate-spin text-indigo-400 mx-auto" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Split Layout Grid */}
      <main className="flex-grow w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex items-center justify-center relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 w-full items-stretch min-h-[75vh]">
          
          {/* LEFT PANEL: Immersive Universe */}
          <div className="hidden lg:flex lg:col-span-6 flex-col justify-between p-8 rounded-[32px] border border-white/5 bg-slate-950/20 backdrop-blur-md relative overflow-hidden select-none">
            {/* Ambient glows inside left side */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-indigo-500/10 blur-[80px] pointer-events-none" />
            
            {/* Header Branding */}
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-650 flex items-center justify-center text-white relative shadow-lg">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h1 className="bg-gradient-to-r from-blue-400 via-indigo-400 to-cyan-400 bg-clip-text text-transparent uppercase font-black tracking-widest text-[13px]">
                  AI Resume Builder
                </h1>
                <p className="text-[9px] uppercase tracking-wider text-slate-500 font-mono -mt-0.5">
                  AI Career Operating System
                </p>
              </div>
            </div>

            {/* Core Neural Visualizer */}
            <div className="my-auto flex items-center justify-center relative py-12">
              <AICoreSphere />
              
              {/* Floating Widgets around Core */}
              <motion.div 
                animate={reducedMotion ? {} : { y: [0, -8, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute top-0 -left-6 scale-[0.85] origin-bottom"
              >
                <ATSScoreGauge targetScore={98} />
              </motion.div>

              <motion.div 
                animate={reducedMotion ? {} : { y: [0, 8, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
                className="absolute bottom-0 -left-2 scale-[0.85]"
              >
                <SkillRadarChart />
              </motion.div>

              <motion.div 
                animate={reducedMotion ? {} : { y: [0, -6, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                className="absolute top-4 -right-8 scale-[0.8]"
              >
                <KeywordMatchMatrix />
              </motion.div>

              {/* Resume Analytics Custom Trend Chart */}
              <motion.div
                animate={reducedMotion ? {} : { y: [0, 6, 0] }}
                transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
                className="absolute bottom-4 -right-6 p-4 rounded-2xl bg-slate-950/45 border border-slate-900 backdrop-blur-md w-40 hover:border-cyan-500/30 transition-all duration-300"
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[9px] font-black tracking-widest text-slate-500 uppercase">View Analytics</span>
                  <span className="text-[8px] text-cyan-400 font-bold font-mono">+28%</span>
                </div>
                <div className="h-10 flex items-end justify-between gap-1 pt-2">
                  <div className="w-3 bg-slate-900 hover:bg-cyan-500/30 h-2 rounded transition-all" />
                  <div className="w-3 bg-slate-900 hover:bg-cyan-500/30 h-4 rounded transition-all" />
                  <div className="w-3 bg-slate-900 hover:bg-cyan-500/30 h-3 rounded transition-all" />
                  <div className="w-3 bg-slate-900 hover:bg-cyan-500/30 h-6 rounded transition-all" />
                  <div className="w-3 bg-cyan-400/20 border border-cyan-400/40 h-8 rounded animate-pulse" />
                </div>
                <div className="text-[8px] font-mono text-slate-500 mt-2 text-center">Resume downloads peak</div>
              </motion.div>
            </div>

            {/* AI Coach Live Telemetry Ticker Feed */}
            <div className="rounded-xl border border-slate-900 bg-slate-950/60 p-3.5 backdrop-blur-sm flex items-center gap-3 font-mono text-[10px] text-slate-450">
              <Terminal className="w-4 h-4 text-indigo-400 shrink-0 animate-pulse" />
              <div className="overflow-hidden whitespace-nowrap text-ellipsis w-full">
                <span className="text-cyan-400 mr-1">&gt;</span>
                {coachFeed}
              </div>
            </div>
          </div>

          {/* RIGHT PANEL: Auth glassmorphic interface */}
          <div className="lg:col-span-6 flex flex-col justify-center items-center">
            
            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', damping: 25, stiffness: 140 }}
              className={`w-full max-w-md ${shakeCard ? 'animate-shake' : ''}`}
            >
              
              {/* Glassmorphic card */}
              <div 
                ref={cardRef}
                style={{
                  background: theme === 'high-contrast' 
                    ? '#000000' 
                    : 'var(--card-bg)',
                  borderColor: theme === 'high-contrast'
                    ? '#ffffff'
                    : 'var(--card-border)'
                }}
                className="relative rounded-[32px] p-6 sm:p-8 shadow-2xl border backdrop-blur-2xl overflow-hidden transition-all duration-300 group/card"
              >
                
                {/* Spotlight hover effect gradient */}
                {!highContrast && (
                  <div 
                    className="absolute inset-0 opacity-0 group-hover/card:opacity-100 transition-opacity duration-500 pointer-events-none"
                    style={{
                      background: `radial-gradient(400px circle at var(--mouse-x) var(--mouse-y), rgba(99, 102, 241, 0.08), transparent 80%)`
                    }}
                  />
                )}

                {/* Form header content */}
                <div className="text-center mb-6">
                  
                  {/* Subtle top indicator for palette shortcut */}
                  <button 
                    type="button"
                    onClick={() => setCmdOpen(true)}
                    className="mx-auto mb-4 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-900/60 bg-slate-950/45 text-[9px] font-mono text-slate-400 hover:text-slate-200 transition-colors uppercase tracking-wider"
                  >
                    <Keyboard className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Press</span>
                    <kbd className="px-1 py-0.5 rounded bg-slate-900 border border-slate-800 text-[8.5px] text-white">Ctrl + K</kbd>
                    <span>for actions</span>
                  </button>

                  <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-foreground font-mono">
                    {timeGreeting}
                  </h2>
                  <p className="mt-2 text-xs text-text-muted font-mono uppercase tracking-wider">
                    Continue Building Your Career Future
                  </p>
                </div>

                {/* Main Views switcher */}
                <AnimatePresence mode="wait">
                  {!showForgotPassword ? (
                    
                    /* LOGIN VIEW */
                    <motion.div
                      key="login-view"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.2 }}
                    >
                      <form onSubmit={handleSubmit} className="space-y-4">
                        
                        {/* Error Alert panel */}
                        {error && (
                          <motion.div 
                            initial={{ opacity: 0, y: -8 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 dark:text-red-400 text-xs font-semibold flex items-start gap-2.5"
                          >
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{error}</span>
                          </motion.div>
                        )}

                        <div className="space-y-3.5">
                          
                          {/* Email Input */}
                          <div className="relative">
                            <label 
                              htmlFor="email" 
                              className={`block text-[10px] font-mono font-bold uppercase tracking-widest mb-1.5 transition-colors ${
                                isEmailValid === false ? 'text-red-400' : isEmailValid === true ? 'text-emerald-400' : 'text-text-muted'
                              }`}
                            >
                              Email Address
                            </label>
                            <div className="relative">
                              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Mail className="h-4 w-4 text-text-muted" />
                              </span>
                              <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className={`block w-full pl-10 pr-10 py-3 glass-input text-foreground text-sm font-mono border transition-all ${
                                  isEmailValid === false 
                                    ? 'border-red-500/30 focus:border-red-500 focus:ring-red-500/10' 
                                    : isEmailValid === true 
                                      ? 'border-emerald-500/30 focus:border-emerald-500 focus:ring-emerald-500/10'
                                      : 'border-input-border focus:border-indigo-500 focus:ring-indigo-500/10'
                                }`}
                                placeholder="you@example.com"
                                aria-invalid={isEmailValid === false}
                              />
                              <span className="absolute inset-y-0 right-0 pr-3 flex items-center">
                                {isEmailValid === true && (
                                  <CheckCircle2 className="h-4 w-4 text-emerald-400 animate-pulse" />
                                )}
                                {isEmailValid === false && (
                                  <AlertCircle className="h-4 w-4 text-red-400" />
                                )}
                              </span>
                            </div>
                          </div>

                          {/* Password Input */}
                          <div className="relative">
                            <div className="flex justify-between items-center mb-1.5">
                              <label htmlFor="password" className="block text-[10px] font-mono font-bold uppercase tracking-widest text-text-muted">
                                Password
                              </label>
                            </div>
                            <div className="relative">
                              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Lock className="h-4 w-4 text-text-muted" />
                              </span>
                              <input
                                id="password"
                                name="password"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="current-password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                onKeyDown={handleKeyDown}
                                onKeyUp={handleKeyUp}
                                className="block w-full pl-10 pr-10 py-3 glass-input text-foreground text-sm font-mono border border-input-border focus:border-indigo-500 focus:ring-indigo-500/10"
                                placeholder="••••••••"
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute inset-y-0 right-0 pr-3 flex items-center text-text-muted hover:text-foreground transition-colors cursor-pointer"
                                title={showPassword ? 'Hide password' : 'Show password'}
                              >
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                              </button>
                            </div>

                            {/* Caps Lock warning indicator */}
                            <AnimatePresence>
                              {capsLockActive && (
                                <motion.div 
                                  initial={{ opacity: 0, y: 2 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: 2 }}
                                  className="absolute right-0 top-[-26px] bg-amber-500/15 border border-amber-500/25 px-2 py-0.5 rounded text-[8px] font-mono text-amber-400 flex items-center gap-1 uppercase tracking-widest"
                                >
                                  <Key className="w-2.5 h-2.5 animate-bounce" />
                                  <span>Caps Lock Active</span>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>

                        {/* Remember & Forgot Row */}
                        <div className="flex items-center justify-between text-xs font-mono select-none pt-1">
                          <label className="flex items-center gap-2 cursor-pointer text-text-muted hover:text-foreground transition-colors">
                            <input
                              type="checkbox"
                              checked={rememberMe}
                              onChange={(e) => setRememberMe(e.target.checked)}
                              className="rounded border-input-border bg-slate-950 text-indigo-650 focus:ring-0 w-3.5 h-3.5 cursor-pointer"
                            />
                            <span>Remember Me</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => setShowForgotPassword(true)}
                            className="font-medium text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer hover:underline"
                          >
                            Forgot Password?
                          </button>
                        </div>

                        {/* Submit button */}
                        <button
                          type="submit"
                          disabled={isPending}
                          className="w-full flex items-center justify-center py-3.5 px-4 rounded-xl text-sm font-bold text-white bg-gradient-premium hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-indigo-550/20 transition-all shadow-lg shadow-indigo-600/10 disabled:opacity-50 disabled:cursor-not-allowed group cursor-pointer font-mono uppercase tracking-widest text-[11px]"
                        >
                          {isPending ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <>
                              Sign In
                              <ArrowRight className="ml-2 w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                            </>
                          )}
                        </button>
                      </form>

                      {/* Divider logic */}
                      <div className="relative my-5">
                        <div className="absolute inset-0 flex items-center">
                          <div className="w-full border-t border-slate-900/60" />
                        </div>
                        <div className="relative flex justify-center text-[9px] uppercase tracking-widest font-mono">
                          <span className="bg-[#0b0c16] px-3.5 text-text-muted rounded-full py-0.5 border border-slate-900/60 backdrop-blur-sm">
                            Social telemetry
                          </span>
                        </div>
                      </div>

                      {/* Social OAuth Buttons */}
                      <div className="grid grid-cols-2 gap-3.5">
                        {/* Google Social */}
                        <button
                          type="button"
                          onClick={() => handleSocialLogin('google')}
                          className="relative flex items-center justify-center gap-2.5 py-3 border border-input-border hover:border-slate-700/80 rounded-xl bg-slate-950/40 hover:bg-slate-900/40 text-xs font-semibold text-foreground transition-all cursor-pointer font-mono group"
                        >
                          {lastProvider === 'google' && (
                            <span className="absolute top-[-7px] right-2 bg-indigo-500/20 border border-indigo-500/30 text-[7px] text-indigo-400 px-1 rounded uppercase tracking-wider font-bold animate-pulse">
                              Last used
                            </span>
                          )}
                          <svg className="w-4 h-4 text-foreground transition-transform group-hover:scale-110" viewBox="0 0 24 24">
                            <path
                              fill="currentColor"
                              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                            />
                            <path
                              fill="currentColor"
                              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                            />
                            <path
                              fill="currentColor"
                              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                            />
                            <path
                              fill="currentColor"
                              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                            />
                          </svg>
                          <span>Google</span>
                        </button>

                        {/* GitHub Social */}
                        <button
                          type="button"
                          onClick={() => handleSocialLogin('github')}
                          className="relative flex items-center justify-center gap-2.5 py-3 border border-input-border hover:border-slate-700/80 rounded-xl bg-slate-950/40 hover:bg-slate-900/40 text-xs font-semibold text-foreground transition-all cursor-pointer font-mono group"
                        >
                          {lastProvider === 'github' && (
                            <span className="absolute top-[-7px] right-2 bg-indigo-500/20 border border-indigo-500/30 text-[7px] text-indigo-400 px-1 rounded uppercase tracking-wider font-bold animate-pulse">
                              Last used
                            </span>
                          )}
                          <GithubIcon className="w-4 h-4 text-foreground transition-transform group-hover:scale-110" />
                          <span>GitHub</span>
                        </button>
                      </div>

                      {/* Link redirect to Signup */}
                      <div className="mt-6 pt-5 border-t border-slate-900/60 text-center">
                        <p className="text-xs text-text-muted font-mono">
                          Don&apos;t have an account?{' '}
                          <Link
                            href="/signup"
                            className="font-bold text-indigo-400 hover:text-indigo-300 transition-colors"
                          >
                            Sign up free
                          </Link>
                        </p>
                      </div>
                    </motion.div>
                  ) : (
                    
                    /* FORGOT PASSWORD VIEW */
                    <motion.div
                      key="forgot-password-view"
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -10 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      <button
                        type="button"
                        onClick={() => { setShowForgotPassword(false); setError(null); }}
                        className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-foreground font-mono transition-colors cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Back to Login</span>
                      </button>

                      {forgotPasswordSent ? (
                        <div className="text-center py-6 space-y-4 font-mono">
                          <div className="inline-flex w-12 h-12 rounded-full bg-emerald-550/15 border border-emerald-550/25 items-center justify-center text-emerald-450 mx-auto">
                            <Check className="w-6 h-6 animate-pulse" />
                          </div>
                          <h3 className="text-lg font-bold text-foreground">Reset Request Dispatched</h3>
                          <p className="text-xs text-slate-400 leading-relaxed max-w-sm mx-auto">
                            If an account matches <strong className="text-slate-200">{forgotPasswordEmail}</strong>, a secure reset sequence authorization code link has been transmitted.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setShowForgotPassword(false);
                              setForgotPasswordSent(false);
                              setForgotPasswordEmail('');
                            }}
                            className="text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors underline"
                          >
                            Back to sign in
                          </button>
                        </div>
                      ) : (
                        <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                          <div className="bg-indigo-500/5 border border-indigo-500/15 rounded-2xl p-4 text-xs font-mono leading-relaxed text-text-muted">
                            Enter your email coordinates. The system will dispatch a spatial recovery payload link allowing password re-entry parameters definition.
                          </div>

                          {error && (
                            <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 dark:text-red-400 text-xs font-semibold flex items-start gap-2.5">
                              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                              <span>{error}</span>
                            </div>
                          )}

                          <div className="relative">
                            <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-text-muted mb-1.5">
                              Email Address
                            </label>
                            <div className="relative">
                              <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Mail className="h-4 w-4 text-text-muted" />
                              </span>
                              <input
                                type="email"
                                required
                                value={forgotPasswordEmail}
                                onChange={(e) => setForgotPasswordEmail(e.target.value)}
                                className="block w-full pl-10 pr-4 py-3 glass-input text-foreground text-sm font-mono border border-input-border focus:border-indigo-500 focus:ring-indigo-550/10"
                                placeholder="you@example.com"
                              />
                            </div>
                          </div>

                          <button
                            type="submit"
                            disabled={forgotPasswordPending}
                            className="w-full flex items-center justify-center py-3.5 px-4 rounded-xl text-sm font-bold text-white bg-gradient-premium hover:opacity-95 focus:outline-none transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed group cursor-pointer font-mono uppercase tracking-widest text-[11px]"
                          >
                            {forgotPasswordPending ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <>
                                Dispatch Link
                                <ArrowRight className="ml-2 w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                              </>
                            )}
                          </button>
                        </form>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Secure Trust Footer Card Info */}
              <div className="mt-5 p-4 rounded-2xl border border-white/5 bg-slate-950/20 backdrop-blur-md text-[10px] font-mono text-center text-text-muted flex justify-between items-center max-w-sm mx-auto shadow-lg">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span className="text-left leading-tight">Protected by <br /><strong className="text-slate-350">Supabase Auth</strong></span>
                </div>
                <div className="h-6 w-px bg-slate-900" />
                <div className="text-right leading-tight">
                  Encrypted Session <br />
                  <span className="text-slate-350 font-bold">Privacy First</span>
                </div>
              </div>

            </motion.div>
          </div>

        </div>
      </main>

      {/* Floating Settings & Accessibility Controls */}
      <div className="fixed bottom-5 right-5 z-[999]">
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowAccessMenu(!showAccessMenu)}
            className="p-3 rounded-full bg-slate-950/80 border border-slate-800 hover:border-slate-650 hover:bg-slate-900/90 text-slate-350 hover:text-white transition-all shadow-2xl cursor-pointer"
            title="Open Theme & Accessibility settings"
          >
            <Accessibility className="w-5 h-5" />
          </button>

          <AnimatePresence>
            {showAccessMenu && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 12 }}
                className="absolute bottom-14 right-0 w-64 p-4 rounded-2xl bg-slate-950/95 border border-slate-850 backdrop-blur-md shadow-3xl font-mono text-xs space-y-4 text-left"
              >
                <div className="pb-2.5 border-b border-slate-900 flex justify-between items-center">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Settings Engine</span>
                  <span className="text-[8px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-1 rounded font-bold uppercase">v2035</span>
                </div>

                {/* Switch Theme Section */}
                <div className="space-y-2">
                  <span className="block text-[9px] uppercase tracking-wider text-slate-500 font-bold">Active Theme</span>
                  <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                    {[
                      { id: 'space-dark', name: 'Space Dark' },
                      { id: 'vision-light', name: 'Vision Light' },
                      { id: 'neon-cyber', name: 'Neon Cyber' },
                      { id: 'midnight-purple', name: 'Midnight Purple' }
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => changeTheme(t.id as any)}
                        className={`px-2 py-1.5 rounded-lg border text-left truncate transition-all cursor-pointer ${
                          theme === t.id 
                            ? 'border-indigo-500 bg-indigo-550/10 text-indigo-400 font-bold' 
                            : 'border-slate-900 bg-slate-950 text-slate-400 hover:text-white'
                        }`}
                      >
                        {t.name}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Accessibility Toggles */}
                <div className="space-y-2 pt-1 border-t border-slate-900">
                  <span className="block text-[9px] uppercase tracking-wider text-slate-500 font-bold">Accessibility Modes</span>
                  
                  {/* High Contrast Mode */}
                  <label className="flex items-center justify-between p-1.5 rounded-lg border border-slate-900 bg-slate-950/60 hover:bg-slate-950 text-slate-400 hover:text-white cursor-pointer transition-colors">
                    <span>High Contrast</span>
                    <input
                      type="checkbox"
                      checked={highContrast}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        if (checked) {
                          changeTheme('high-contrast');
                        } else {
                          changeTheme('space-dark');
                        }
                      }}
                      className="rounded border-input-border text-indigo-650 focus:ring-0 w-3 h-3 cursor-pointer"
                    />
                  </label>

                  {/* Reduced Motion Mode */}
                  <label className="flex items-center justify-between p-1.5 rounded-lg border border-slate-900 bg-slate-950/60 hover:bg-slate-950 text-slate-400 hover:text-white cursor-pointer transition-colors">
                    <span>Reduced Motion</span>
                    <input
                      type="checkbox"
                      checked={reducedMotion}
                      onChange={toggleReducedMotion}
                      className="rounded border-input-border text-indigo-650 focus:ring-0 w-3 h-3 cursor-pointer"
                    />
                  </label>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Ctrl+K Quick Action Command Palette Modal */}
      <AnimatePresence>
        {cmdOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-md z-[99999] flex items-center justify-center p-4"
            onClick={() => setCmdOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.96, y: -10, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.96, y: -10, opacity: 0 }}
              transition={{ type: 'spring', damping: 24, stiffness: 180 }}
              className="w-full max-w-lg rounded-2xl border border-slate-850 bg-slate-950/95 backdrop-blur-xl shadow-2xl p-4 overflow-hidden font-mono text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2 pb-3 border-b border-slate-900 mb-2">
                <Search className="w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={cmdSearch}
                  onChange={(e) => setCmdSearch(e.target.value)}
                  onKeyDown={handleCmdKeyDown}
                  className="bg-transparent text-foreground border-0 w-full focus:ring-0 focus:outline-none placeholder-slate-500 font-mono text-xs"
                  placeholder="Type parameters to filter auth sequences..."
                  autoFocus
                />
                <span className="text-[8px] font-black uppercase text-indigo-400 border border-indigo-500/20 px-1 rounded select-none shrink-0">
                  Ctrl + K Panel
                </span>
              </div>

              {/* Options lists */}
              <div className="max-h-60 overflow-y-auto space-y-1.5 custom-scrollbar pr-1">
                {filteredCmdOptions.length > 0 ? (
                  filteredCmdOptions.map((opt, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        opt.action();
                        setCmdOpen(false);
                      }}
                      className={`w-full flex justify-between items-center p-2 rounded-lg text-left transition-colors cursor-pointer ${
                        cmdIndex === i 
                          ? 'bg-indigo-500/10 border border-indigo-500/25 text-indigo-400 font-bold' 
                          : 'border border-transparent text-slate-400 hover:bg-slate-900/60 hover:text-white'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                      <span className="text-[8px] bg-slate-900 border border-slate-800 text-slate-500 px-1.5 py-0.5 rounded uppercase font-light">
                        {opt.category}
                      </span>
                    </button>
                  ))
                ) : (
                  <div className="text-center py-6 text-text-muted text-[10px]">
                    No search coordinates found. Try other keywords.
                  </div>
                )}
              </div>

              {/* Commands guide footer */}
              <div className="mt-3 pt-2.5 border-t border-slate-900/60 flex justify-between items-center text-[8px] uppercase tracking-wider text-slate-500 select-none">
                <span>Navigate: ↑↓ arrows</span>
                <span>Trigger: Enter</span>
                <span>Dismiss: Esc</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#020308] text-slate-450 font-mono text-xs gap-3">
        <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
        <span>Initializing Secure Session Coordinate Systems...</span>
      </div>
    }>
      <LoginForm />
    </React.Suspense>
  );
}
