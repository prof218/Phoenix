import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { startSession, getSession, submitAnswer } from '../lib/api';

interface FormState {
  sessionId: string | null;
  currentScreenId: string | null;
  answers: Record<string, any>;
  status: string | null;
  terminalState: string | null;
  isLoading: boolean;
  error: string | null;
  
  initSession: () => Promise<void>;
  resumeSession: () => Promise<void>;
  answerQuestion: (screenId: string, answer: any) => Promise<void>;
  reset: () => void;
}

export const useFormStore = create<FormState>()(
  persist(
    (set, get) => ({
      sessionId: null,
      currentScreenId: null,
      answers: {},
      status: null,
      terminalState: null,
      isLoading: false,
      error: null,

      initSession: async () => {
        try {
          set({ isLoading: true, error: null });
          const data = await startSession();
          set({
            sessionId: data.id,
            currentScreenId: data.currentScreenId,
            answers: data.answers,
            status: data.status,
            terminalState: data.terminalState,
            isLoading: false,
          });
        } catch (error) {
          set({ error: 'Failed to initialize session', isLoading: false });
        }
      },

      resumeSession: async () => {
        const { sessionId, initSession } = get();
        if (!sessionId) return;
        
        try {
          set({ isLoading: true, error: null });
          const data = await getSession(sessionId);
          set({
            currentScreenId: data.currentScreenId,
            answers: data.answers,
            status: data.status,
            terminalState: data.terminalState,
            isLoading: false,
          });
        } catch (error) {
          // If session is expired/not-found, restart automatically
          await initSession();
        }
      },

      answerQuestion: async (screenId: string, answer: any) => {
        const { sessionId, status } = get();
        if (!sessionId) return;
        // Guard: never submit to an already-completed session
        if (status === 'COMPLETED') return;
        
        try {
          set({ isLoading: true, error: null });
          const data = await submitAnswer(sessionId, screenId, answer);
          set({
            currentScreenId: data.currentScreenId,
            answers: data.answers,
            status: data.status,
            terminalState: data.terminalState,
            isLoading: false,
          });
        } catch (error) {
          set({ error: 'Failed to save answer. Please try again.', isLoading: false });
        }
      },

      reset: () => {
        set({
          sessionId: null,
          currentScreenId: null,
          answers: {},
          status: null,
          terminalState: null,
          error: null,
        });
      },
    }),
    {
      name: 'glp1-form-storage',
      // Exclude transient UI state — these should never be restored from localStorage
      partialize: (state) => ({
        sessionId: state.sessionId,
        currentScreenId: state.currentScreenId,
        answers: state.answers,
        status: state.status,
        terminalState: state.terminalState,
      }),
    }
  )
);
