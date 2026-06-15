'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cpu, Sparkles, Send, Bot, User, X } from 'lucide-react';
import { fadeInUpVariants, springTransitions } from './dashboard-animation-utils';

interface AIAssistantPanelProps {
  onClose?: () => void;
}

export function AIAssistantPanel({ onClose }: AIAssistantPanelProps) {
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'jarvis'; text: string }>>([
    { sender: 'jarvis', text: 'Jarvis active. I have analyzed your resume workspace telemetry. Would you like me to optimize bullet metrics or scan skill gaps?' }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const suggestions = [
    'Scan skill density gaps',
    'Optimize experience verbs',
    'Verify ATS layout specs',
  ];

  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isTyping) return;
    
    const userMsg = text;
    setMessages((prev) => [...prev, { sender: 'user', text: userMsg }]);
    setInputText('');
    setIsTyping(true);

    // Simulate Jarvis thinking & responding
    await new Promise((r) => setTimeout(r, 1200));

    let response = '';
    const lower = userMsg.toLowerCase();
    if (lower.includes('skill') || lower.includes('gap')) {
      response = 'CO-PILOT DIALOG: Skill analyzer reports technical density is high (85%), but leadership metrics are sparse. Try adding project keywords like "Agile frameworks" or "cross-functional coordination".';
    } else if (lower.includes('optimize') || lower.includes('verb') || lower.includes('star')) {
      response = 'CO-PILOT DIALOG: Found 3 action bullets without numeric outcomes. I suggest changing passive statements (e.g., "wrote test scripts") into STAR metrics (e.g., "Deployed 40+ automated test scripts, reducing crash latency rates by 18%").';
    } else {
      response = 'CO-PILOT DIALOG: Telemetry update operational. Select a resume draft in your editor workspace to deploy targeted rewrite diagnostics.';
    }

    setMessages((prev) => [...prev, { sender: 'jarvis', text: response }]);
    setIsTyping(false);
  };

  return (
    <div className="h-full flex flex-col justify-between font-mono bg-slate-950/60 backdrop-blur-xl border border-slate-900 rounded-3xl p-5 select-none relative overflow-hidden group">
      {/* Laser highlight spotlights */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-[60px] pointer-events-none" />

      {/* Header bar */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-900/60">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-indigo-400 animate-pulse" />
          <span className="text-xs font-black tracking-wider text-slate-100 uppercase">Jarvis_Co-Pilot</span>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg border border-slate-900 text-slate-500 hover:text-slate-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Central Interactive AI Orb Visual */}
      <div className="flex flex-col items-center py-6 border-b border-slate-900/40 relative">
        <motion.div
          animate={{
            scale: [0.95, 1.05, 0.95],
            boxShadow: [
              '0 0 15px rgba(99, 102, 241, 0.2)',
              '0 0 30px rgba(99, 102, 241, 0.4)',
              '0 0 15px rgba(99, 102, 241, 0.2)',
            ]
          }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          className="w-16 h-16 rounded-full bg-gradient-to-tr from-indigo-500/20 via-cyan-400/25 to-purple-500/20 border border-indigo-500/30 flex items-center justify-center relative shadow-[0_0_20px_rgba(99,102,241,0.15)]"
        >
          <div className="absolute inset-1 rounded-full bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
          <Sparkles className="w-5 h-5 text-cyan-400 animate-pulse" />
        </motion.div>
        <span className="text-[8px] uppercase tracking-widest text-slate-500 mt-2.5 font-black">
          Core Orb State: Listening
        </span>
      </div>

      {/* Conversations Stream */}
      <div className="flex-grow overflow-y-auto py-4.5 space-y-4 max-h-[260px] custom-scrollbar">
        <AnimatePresence>
          {messages.map((msg, i) => (
            <motion.div
              key={i}
              variants={fadeInUpVariants(0.05)}
              initial="hidden"
              animate="visible"
              className={`flex items-start gap-2.5 ${msg.sender === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div className={`p-1.5 rounded-lg border ${
                msg.sender === 'user' ? 'bg-slate-900 border-slate-800 text-indigo-400' : 'bg-slate-950 border-slate-900 text-cyan-400'
              }`}>
                {msg.sender === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
              </div>
              <div className={`text-xxs p-3 rounded-2xl max-w-[80%] font-light leading-relaxed border ${
                msg.sender === 'user' 
                  ? 'bg-indigo-500/5 border-indigo-500/10 text-indigo-100 rounded-tr-none' 
                  : 'bg-slate-950/40 border-slate-900/60 text-slate-300 rounded-tl-none'
              }`}>
                {msg.text}
              </div>
            </motion.div>
          ))}
          {isTyping && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-2 text-[10px] text-emerald-400 animate-pulse pl-1"
            >
              <LoaderDots />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Suggestions and inputs bar */}
      <div className="space-y-3 pt-3 border-t border-slate-900/60">
        <div className="flex flex-wrap gap-2">
          {suggestions.map((text, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendMessage(text)}
              className="px-2.5 py-1 text-[8.5px] font-bold border border-slate-900 hover:border-indigo-500/20 bg-slate-950 hover:bg-indigo-500/10 text-slate-400 hover:text-slate-200 rounded-full transition-all cursor-pointer"
            >
              {text}
            </button>
          ))}
        </div>

        <div className="relative">
          <input
            type="text"
            placeholder="Type directive instructions..."
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(inputText)}
            className="w-full pl-3.5 pr-10 py-2 bg-slate-950 border border-slate-900 focus:border-indigo-500 text-xxs rounded-xl focus:outline-none placeholder-slate-600 text-white"
          />
          <button
            type="button"
            onClick={() => handleSendMessage(inputText)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-indigo-400 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

    </div>
  );
}

function LoaderDots() {
  return (
    <span className="flex gap-1.5 items-center">
      Jarvis is analyzing
      <span className="flex gap-1">
        <span className="w-1 h-1 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '0s' }} />
        <span className="w-1 h-1 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '0.2s' }} />
        <span className="w-1 h-1 rounded-full bg-emerald-400 animate-bounce" style={{ animationDelay: '0.4s' }} />
      </span>
    </span>
  );
}
