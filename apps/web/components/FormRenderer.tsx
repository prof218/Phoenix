'use client';

import { useEffect, useState } from 'react';
import { useFormStore } from '../store/useFormStore';
import { glp1EligibilityForm } from '@glp1/shared-types';
import { ProgressBar } from './ProgressBar';
import { ScreenRenderer } from './ScreenRenderer';
import { Loader2 } from 'lucide-react';

export function FormRenderer() {
  const { sessionId, currentScreenId, initSession, resumeSession, answerQuestion } = useFormStore();
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    async function setup() {
      while (!useFormStore.persist.hasHydrated()) {
        await new Promise((r) => setTimeout(r, 10));
      }
      
      const hydratedSessionId = useFormStore.getState().sessionId;

      if (hydratedSessionId) {
        await useFormStore.getState().resumeSession();
      } else {
        await useFormStore.getState().initSession();
      }
      setIsInitializing(false);
    }

    setup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-submit computed screens (like BMI calculation)
  const currentScreen = currentScreenId
    ? glp1EligibilityForm.screens.find((s) => s.id === currentScreenId)
    : null;

  useEffect(() => {
    if (
      currentScreen?.type === 'computed' &&
      currentScreenId &&
      !isInitializing
    ) {
      // Auto-submit after a brief delay so the user sees the "processing" state
      const timer = setTimeout(() => {
        answerQuestion(currentScreenId, null);
      }, 1200);
      return () => clearTimeout(timer);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentScreenId, isInitializing]);

  if (isInitializing) {
    return (
      <div
        className="flex flex-col items-center justify-center min-h-[60vh]"
        data-testid="loading-screen"
      >
        <Loader2 className="w-12 h-12 animate-spin text-indigo-500 mb-4" />
        <p className="text-neutral-400 font-medium">Loading your assessment...</p>
      </div>
    );
  }

  if (!currentScreenId || !currentScreen) {
    return (
      <div
        className="flex flex-col items-center justify-center min-h-[60vh] text-center max-w-md mx-auto"
        data-testid="error-screen"
      >
        <h2 className="text-2xl font-bold text-white mb-2">Something went wrong</h2>
        <p className="text-neutral-400 mb-6">
          We could not load the next step of your assessment.
        </p>
        <button
          onClick={() => {
            useFormStore.getState().reset();
            window.location.reload();
          }}
          className="py-3 px-6 bg-neutral-800 hover:bg-neutral-700 text-white font-medium rounded-xl transition-colors"
          data-testid="btn-error-restart"
        >
          Start Over
        </button>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col pt-12 pb-24" data-testid="form-container">
      <ProgressBar />
      <ScreenRenderer key={currentScreen.id} screen={currentScreen} />
    </div>
  );
}
