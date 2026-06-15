'use client';

import React, { useEffect, useState, useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

interface CursorSystemProps {
  theme: 'space-dark' | 'vision-light' | 'neon-cyber' | 'midnight-purple';
}

export function CursorSystem({ theme }: CursorSystemProps) {
  const [mounted, setMounted] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isMagnetic, setIsMagnetic] = useState(false);
  const [hidden, setHidden] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Position motion variables
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);

  // Spring physics for pointer ring lag
  const springConfig = { damping: 25, stiffness: 250, mass: 0.5 };
  const ringX = useSpring(cursorX, springConfig);
  const ringY = useSpring(cursorY, springConfig);

  const magneticTargetRef = useRef<HTMLElement | null>(null);

  // Color mapping matching active themes
  const ringColors = {
    'space-dark': 'border-indigo-500/60 bg-indigo-500/5',
    'vision-light': 'border-indigo-600/50 bg-indigo-600/5',
    'neon-cyber': 'border-emerald-500/70 bg-emerald-500/5',
    'midnight-purple': 'border-purple-500/70 bg-purple-500/5',
  };

  const dotColors = {
    'space-dark': 'bg-cyan-400',
    'vision-light': 'bg-indigo-600',
    'neon-cyber': 'bg-emerald-400',
    'midnight-purple': 'bg-pink-400',
  };

  useEffect(() => {
    // Disable on touch screens
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    
    setTimeout(() => {
      setReducedMotion(mediaQuery.matches);
      if (!isTouch && !mediaQuery.matches) {
        setMounted(true);
      }
    }, 0);
    if (isTouch || mediaQuery.matches) return;

    const handleMouseMove = (e: MouseEvent) => {
      setHidden(false);
      
      // Calculate coordinates for mouse spotlights in cards
      document.documentElement.style.setProperty('--mouse-x', `${e.clientX}px`);
      document.documentElement.style.setProperty('--mouse-y', `${e.clientY}px`);

      if (isMagnetic && magneticTargetRef.current) {
        const rect = magneticTargetRef.current.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        // Soft pull towards the button center
        const pullX = centerX + (e.clientX - centerX) * 0.25;
        const pullY = centerY + (e.clientY - centerY) * 0.25;
        
        cursorX.set(pullX);
        cursorY.set(pullY);
      } else {
        cursorX.set(e.clientX);
        cursorY.set(e.clientY);
      }
    };

    const handleMouseLeave = () => setHidden(true);
    const handleMouseEnter = () => setHidden(false);

    // Scan interactive anchors
    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const hoverable = target.closest('a, button, [role="button"], [data-magnetic="true"]');
      
      if (hoverable) {
        setIsHovered(true);
        if (hoverable.getAttribute('data-magnetic') === 'true') {
          setIsMagnetic(true);
          magneticTargetRef.current = hoverable as HTMLElement;
        }
      } else {
        setIsHovered(false);
        setIsMagnetic(false);
        magneticTargetRef.current = null;
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);
    window.addEventListener('mouseover', handleMouseOver);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
      window.removeEventListener('mouseover', handleMouseOver);
    };
  }, [isMagnetic, cursorX, cursorY]);

  if (!mounted || hidden || reducedMotion) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[9999] select-none">
      {/* Outer spring ring */}
      <motion.div
        className={`fixed top-0 left-0 w-8 h-8 -ml-4 -mt-4 rounded-full border pointer-events-none transition-all duration-200 ease-out ${ringColors[theme]}`}
        style={{
          x: ringX,
          y: ringY,
          scale: isHovered ? (isMagnetic ? 1.5 : 1.25) : 1,
        }}
      />
      {/* Centered precision dot */}
      <motion.div
        className={`fixed top-0 left-0 w-1.5 h-1.5 -ml-[3px] -mt-[3px] rounded-full pointer-events-none transition-transform duration-100 ${dotColors[theme]}`}
        style={{
          x: cursorX,
          y: cursorY,
          scale: isHovered ? 0.5 : 1,
        }}
      />
    </div>
  );
}
