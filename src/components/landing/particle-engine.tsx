'use client';

import React, { useRef, useEffect, useState } from 'react';

interface ParticleEngineProps {
  theme: 'space-dark' | 'vision-light' | 'neon-cyber' | 'midnight-purple';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
}

// Colors matching the Holographic Theme Engine - Static definition
const themeColors = {
  'space-dark': ['rgba(99, 102, 241, 0.45)', 'rgba(59, 130, 246, 0.45)', 'rgba(244, 63, 94, 0.35)'],
  'vision-light': ['rgba(79, 70, 229, 0.25)', 'rgba(37, 99, 235, 0.25)', 'rgba(13, 148, 136, 0.25)'],
  'neon-cyber': ['rgba(34, 197, 94, 0.5)', 'rgba(16, 185, 129, 0.4)', 'rgba(20, 184, 166, 0.4)'],
  'midnight-purple': ['rgba(168, 85, 247, 0.5)', 'rgba(139, 92, 246, 0.5)', 'rgba(236, 72, 153, 0.35)'],
};

export function ParticleEngine({ theme }: ParticleEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const fpsMeasurements = useRef<number[]>([]);
  const lastTime = useRef<number>(0);
  const currentMaxParticles = useRef<number>(80);
  const particles = useRef<Particle[]>([]);
  const isVisible = useRef<boolean>(true);

  // Check reduced motion & performance settings on mount
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setTimeout(() => {
      setReducedMotion(mediaQuery.matches);
    }, 0);

    const handleMotionChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
    };
    mediaQuery.addEventListener('change', handleMotionChange);

    // Intersection observer to pause off-screen animations
    if (canvasRef.current) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            isVisible.current = entry.isIntersecting;
          });
        },
        { threshold: 0.05 }
      );
      observer.observe(canvasRef.current);
      return () => {
        mediaQuery.removeEventListener('change', handleMotionChange);
        observer.disconnect();
      };
    }
    return () => mediaQuery.removeEventListener('change', handleMotionChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle canvas dimensions
    const resizeCanvas = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      
      // Responsive particle thresholds
      if (canvas.width < 768) {
        currentMaxParticles.current = 25; // Low count on mobile
      } else {
        currentMaxParticles.current = 75; // Standard high count
      }
      initParticles();
    };

    const initParticles = () => {
      particles.current = [];
      const count = currentMaxParticles.current;
      const palette = themeColors[theme];
      
      for (let i = 0; i < count; i++) {
        particles.current.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 0.45,
          vy: (Math.random() - 0.5) * 0.45,
          radius: Math.random() * 2 + 1,
          color: palette[Math.floor(Math.random() * palette.length)],
        });
      }
    };

    let animationFrameId: number;

    const render = (time: number) => {
      if (!isVisible.current) {
        animationFrameId = requestAnimationFrame(render);
        return;
      }

      // Calculate performance FPS dynamically
      if (lastTime.current) {
        const delta = time - lastTime.current;
        const fps = Math.round(1000 / delta);
        fpsMeasurements.current.push(fps);
        
        if (fpsMeasurements.current.length > 100) {
          fpsMeasurements.current.shift();
          const averageFps = fpsMeasurements.current.reduce((a, b) => a + b, 0) / fpsMeasurements.current.length;
          
          // Adaptive engine: down-scale particle density if FPS falls below 45
          if (averageFps < 45 && currentMaxParticles.current > 20) {
            currentMaxParticles.current = Math.max(currentMaxParticles.current - 5, 20);
            particles.current = particles.current.slice(0, currentMaxParticles.current);
          }
        }
      }
      lastTime.current = time;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const width = canvas.width;
      const height = canvas.height;
      const maxDistance = 110;

      // Render connectors lines
      const activeParticles = particles.current;
      const activeLen = activeParticles.length;

      for (let i = 0; i < activeLen; i++) {
        const p1 = activeParticles[i];
        
        // Update positions
        p1.x += p1.vx;
        p1.y += p1.vy;

        // Bounce conditions
        if (p1.x < 0 || p1.x > width) p1.vx *= -1;
        if (p1.y < 0 || p1.y > height) p1.vy *= -1;

        // Draw dot
        ctx.beginPath();
        ctx.arc(p1.x, p1.y, p1.radius, 0, Math.PI * 2);
        ctx.fillStyle = p1.color;
        ctx.fill();

        // Connect particles
        for (let j = i + 1; j < activeLen; j++) {
          const p2 = activeParticles[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < maxDistance) {
            const alpha = (1 - dist / maxDistance) * 0.15;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = theme === 'vision-light' 
              ? `rgba(79, 70, 229, ${alpha})`
              : `rgba(99, 102, 241, ${alpha})`;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    animationFrameId = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, [theme, reducedMotion]);

  // If reduced motion, render a static network placeholder
  if (reducedMotion) {
    return (
      <div className="absolute inset-0 opacity-[0.08] pointer-events-none select-none overflow-hidden">
        <svg width="100%" height="100%" className="w-full h-full">
          <circle cx="10%" cy="20%" r="2.5" fill="currentColor" />
          <circle cx="85%" cy="30%" r="1.5" fill="currentColor" />
          <circle cx="45%" cy="75%" r="2.5" fill="currentColor" />
          <circle cx="65%" cy="15%" r="2" fill="currentColor" />
          <circle cx="20%" cy="85%" r="1.5" fill="currentColor" />
          <line x1="10%" y1="20%" x2="65%" y2="15%" stroke="currentColor" strokeWidth="0.5" strokeDasharray="4 4" />
          <line x1="45%" y1="75%" x2="20%" y2="85%" stroke="currentColor" strokeWidth="0.5" strokeDasharray="4 4" />
        </svg>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none z-[1]">
      <canvas ref={canvasRef} className="w-full h-full opacity-[0.45] dark:opacity-[0.6]" />
    </div>
  );
}
