'use client';

import { Variants } from 'framer-motion';

// Hardware accelerated spring transitions
export const springTransitions = {
  default: { type: 'spring' as const, stiffness: 100, damping: 15 },
  smooth: { type: 'spring' as const, stiffness: 120, damping: 20 },
  bouncy: { type: 'spring' as const, stiffness: 180, damping: 12 },
  slow: { type: 'spring' as const, stiffness: 50, damping: 25 },
};

// Parallax/Hover/Scroll Variants
export const fadeInUpVariants = (delay = 0): Variants => ({
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { ...springTransitions.smooth, delay },
  },
});

export const scaleInVariants = (delay = 0): Variants => ({
  hidden: { opacity: 0, scale: 0.93 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { ...springTransitions.smooth, delay },
  },
});

export const staggerContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
    },
  },
};

// Holographic scanline blink
export const scanlineBlink: Variants = {
  animate: {
    opacity: [0.15, 0.45, 0.15],
    transition: {
      duration: 3,
      repeat: Infinity,
      ease: 'easeInOut',
    },
  },
};
