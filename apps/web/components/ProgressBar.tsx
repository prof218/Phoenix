'use client';

import { motion } from 'framer-motion';
import { glp1EligibilityForm } from '@glp1/shared-types';
import { useFormStore } from '../store/useFormStore';

export function ProgressBar() {
  const currentScreenId = useFormStore((state) => state.currentScreenId);
  
  if (!currentScreenId) return null;

  // We can roughly calculate progress based on the index of the screen in the schema.
  // This isn't perfect for branching logic, but gives a good enough visual indicator.
  const totalScreens = glp1EligibilityForm.screens.length;
  const currentIndex = glp1EligibilityForm.screens.findIndex(s => s.id === currentScreenId);
  const isTerminal = glp1EligibilityForm.screens[currentIndex]?.type === 'terminal';
  
  // Calculate percentage: if terminal, 100%. Otherwise relative to array (clamped between 5% and 95%)
  const percentage = isTerminal 
    ? 100 
    : Math.max(5, Math.min(95, ((currentIndex + 1) / totalScreens) * 100));

  return (
    <div 
      className="w-full max-w-2xl mx-auto mb-8 px-6"
      data-testid="progress-bar-container"
      role="progressbar"
      aria-valuenow={percentage}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="h-1.5 w-full bg-neutral-800 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
          data-testid="progress-bar-fill"
        />
      </div>
    </div>
  );
}
