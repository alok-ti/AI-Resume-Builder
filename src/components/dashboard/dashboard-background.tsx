'use client';

import React, { useRef, useEffect, useState } from 'react';

interface DashboardBackgroundProps {
  theme: 'dark' | 'light' | 'neon-cyber' | 'midnight-purple'; // Syncing with dashboard values
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
}

const themeColors = {
  dark: ['rgba(99, 102, 241, 0.45)', 'rgba(59, 130, 246, 0.45)', 'rgba(244, 63, 94, 0.3)'],
  light: ['rgba(79, 70, 229, 0.2)', 'rgba(37, 99, 235, 0.2)', 'rgba(13, 148, 136, 0.2)'],
  'neon-cyber': ['rgba(34, 197, 94, 0.5)', 'rgba(16, 185, 129, 0.4)', 'rgba(20, 184, 166, 0.4)'],
  'midnight-purple': ['rgba(168, 85, 247, 0.5)', 'rgba(139, 92, 246, 0.5)', 'rgba(236, 72, 153, 0.35)'],
};

export function DashboardBackground({ theme }: DashboardBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const fpsMeasurements = useRef<number[]>([]);
  const lastTime = useRef<number>(0);
  const currentMaxParticles = useRef<number>(60);
  const particles = useRef<Particle[]>([]);
  const isVisible = useRef<boolean>(true);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setTimeout(() => {
      setReducedMotion(mediaQuery.matches);
    }, 0);

    const handleMotionChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
    };
    mediaQuery.addEventListener('change', handleMotionChange);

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

    const resizeCanvas = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      
      if (canvas.width < 768) {
        currentMaxParticles.current = 15;
      } else {
        currentMaxParticles.current = 50;
      }
      initParticles();
    };

    const initParticles = () => {
      particles.current = [];
      const count = currentMaxParticles.current;
      const palette = themeColors[theme] || themeColors.dark;
      
      for (let i = 0; i < count; i++) {
        particles.current.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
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

      if (lastTime.current) {
        const delta = time - lastTime.current;
        const fps = Math.round(1000 / delta);
        fpsMeasurements.current.push(fps);
        
        if (fpsMeasurements.current.length > 100) {
          fpsMeasurements.current.shift();
          const averageFps = fpsMeasurements.current.reduce((a, b) => a + b, 0) / fpsMeasurements.current.length;
          
          if (averageFps < 45 && currentMaxParticles.current > 15) {
            currentMaxParticles.current = Math.max(currentMaxParticles.current - 5, 15);
            particles.current = particles.current.slice(0, currentMaxParticles.current);
          }
        }
      }
      lastTime.current = time;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const width = canvas.width;
      const height = canvas.height;
      const maxDistance = 120;

      const activeParticles = particles.current;
      const activeLen = activeParticles.length;

      for (let i = 0; i < activeLen; i++) {
        const p1 = activeParticles[i];
        
        p1.x += p1.vx;
        p1.y += p1.vy;

        if (p1.x < 0 || p1.x > width) p1.vx *= -1;
        if (p1.y < 0 || p1.y > height) p1.vy *= -1;

        ctx.beginPath();
        ctx.arc(p1.x, p1.y, p1.radius, 0, Math.PI * 2);
        ctx.fillStyle = p1.color;
        ctx.fill();

        for (let j = i + 1; j < activeLen; j++) {
          const p2 = activeParticles[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < maxDistance) {
            const alpha = (1 - dist / maxDistance) * 0.12;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = theme === 'light' 
              ? `rgba(79, 70, 229, ${alpha})`
              : `rgba(99, 102, 241, ${alpha})`;
            ctx.lineWidth = 0.5;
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

  if (reducedMotion) return null;

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none z-[1]">
      <canvas ref={canvasRef} className="w-full h-full opacity-[0.3] dark:opacity-[0.4]" />
    </div>
  );
}
