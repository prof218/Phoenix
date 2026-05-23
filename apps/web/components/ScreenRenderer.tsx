'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Screen } from '@glp1/shared-types';
import { ArrowRight, CheckCircle2, AlertCircle, XCircle, Loader2 } from 'lucide-react';
import { useFormStore } from '../store/useFormStore';

interface ScreenRendererProps {
  screen: Screen;
}

export function ScreenRenderer({ screen }: ScreenRendererProps) {
  const { answerQuestion, isLoading, error } = useFormStore();
  const [localAnswer, setLocalAnswer] = useState<any>(
    screen.type === 'multiple-choice' ? [] : ''
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  // Note: auto-submission of computed screens is handled centrally in FormRenderer.
  // Do NOT add another auto-submit here — it causes a duplicate submission which
  // fails with "Session is already completed" on the second call.

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    // Validation
    if (screen.validation?.required) {
      if (
        localAnswer === '' ||
        localAnswer === undefined ||
        localAnswer === null ||
        (Array.isArray(localAnswer) && localAnswer.length === 0)
      ) {
        setValidationError(
          screen.validation.customErrorMessage || 'This field is required.'
        );
        return;
      }
    }

    if (screen.type === 'number' && screen.validation) {
      const num = Number(localAnswer);
      if (screen.validation.min !== undefined && num < screen.validation.min) {
        setValidationError(`Value must be at least ${screen.validation.min}.`);
        return;
      }
      if (screen.validation.max !== undefined && num > screen.validation.max) {
        setValidationError(`Value must be at most ${screen.validation.max}.`);
        return;
      }
    }

    answerQuestion(screen.id, localAnswer);
  };

  const handleInfoContinue = () => {
    answerQuestion(screen.id, true);
  };

  const handleMultipleChoiceToggle = (val: any) => {
    setValidationError(null);
    setLocalAnswer((prev: any[]) => {
      if (prev.includes(val)) {
        return prev.filter((item) => item !== val);
      }
      // Exclusive "None" logic
      if (val === 'none') return ['none'];
      if (prev.includes('none')) return [val];
      return [...prev, val];
    });
  };

  const handleSingleChoiceSelect = (val: any) => {
    setValidationError(null);
    setLocalAnswer(val);
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={screen.id}
        initial={{ opacity: 0, y: 15, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -15, scale: 0.98 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-xl mx-auto bg-neutral-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-8 sm:p-12 shadow-2xl"
        data-testid={`screen-${screen.id}`}
        role="region"
        aria-label={screen.title}
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-8" noValidate>
          {/* HEADER */}
          <div className="flex flex-col gap-3">
            {screen.type === 'terminal' && (
              <div className="mb-2" aria-hidden="true">
                {screen.terminalState === 'eligible' && (
                  <CheckCircle2 className="w-12 h-12 text-emerald-400" />
                )}
                {screen.terminalState === 'manual-review' && (
                  <AlertCircle className="w-12 h-12 text-amber-400" />
                )}
                {screen.terminalState === 'ineligible' && (
                  <XCircle className="w-12 h-12 text-rose-400" />
                )}
              </div>
            )}

            <h1
              className="text-3xl font-semibold tracking-tight text-white"
              data-testid={`screen-title-${screen.id}`}
              id={`screen-title-${screen.id}`}
            >
              {screen.title}
            </h1>

            {screen.prompt && (
              <p
                className="text-lg text-neutral-400 leading-relaxed"
                data-testid={`screen-prompt-${screen.id}`}
                id={`screen-prompt-${screen.id}`}
              >
                {screen.prompt}
              </p>
            )}
          </div>

          {/* INPUTS */}
          <div className="flex flex-col gap-4">
            {/* NUMBER INPUT */}
            {screen.type === 'number' && (
              <div>
                <label htmlFor={`input-${screen.id}`} className="sr-only">
                  {screen.title}
                </label>
                <input
                  id={`input-${screen.id}`}
                  type="number"
                  inputMode="numeric"
                  min={screen.validation?.min}
                  max={screen.validation?.max}
                  value={localAnswer}
                  onChange={(e) => {
                    setValidationError(null);
                    setLocalAnswer(e.target.value === '' ? '' : Number(e.target.value));
                  }}
                  aria-describedby={
                    validationError ? `error-${screen.id}` : `screen-prompt-${screen.id}`
                  }
                  aria-invalid={!!validationError}
                  className="w-full bg-neutral-950/50 border border-neutral-800 rounded-2xl px-6 py-4 text-xl text-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 transition-all placeholder:text-neutral-600"
                  placeholder="Enter a number"
                  data-testid={`input-${screen.id}`}
                />
              </div>
            )}

            {/* SINGLE CHOICE INPUT */}
            {screen.type === 'single-choice' && (
              <fieldset aria-describedby={validationError ? `error-${screen.id}` : undefined}>
                <legend className="sr-only">{screen.title}</legend>
                <div className="flex flex-col gap-3" role="radiogroup">
                  {screen.options?.map((opt) => (
                    <label
                      key={opt.id}
                      htmlFor={`radio-${opt.id}`}
                      data-testid={`option-${opt.id}`}
                      className={`flex items-center gap-4 p-5 rounded-2xl border cursor-pointer transition-all has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-500 has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-neutral-950 ${
                        localAnswer === opt.value
                          ? 'bg-indigo-500/10 border-indigo-500/50'
                          : 'bg-neutral-950/50 border-neutral-800 hover:bg-neutral-800/50 hover:border-neutral-700'
                      }`}
                    >
                      <input
                        type="radio"
                        id={`radio-${opt.id}`}
                        name={screen.id}
                        value={String(opt.value)}
                        checked={localAnswer === opt.value}
                        onChange={() => handleSingleChoiceSelect(opt.value)}
                        className="sr-only"
                      />
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                          localAnswer === opt.value
                            ? 'border-indigo-400'
                            : 'border-neutral-600'
                        }`}
                        aria-hidden="true"
                      >
                        {localAnswer === opt.value && (
                          <div className="w-2.5 h-2.5 rounded-full bg-indigo-400" />
                        )}
                      </div>
                      <span className="text-lg font-medium text-neutral-200">
                        {opt.label}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}

            {/* MULTIPLE CHOICE INPUT */}
            {screen.type === 'multiple-choice' && (
              <fieldset aria-describedby={validationError ? `error-${screen.id}` : undefined}>
                <legend className="sr-only">{screen.title}</legend>
                <div className="flex flex-col gap-3">
                  {screen.options?.map((opt) => {
                    const isChecked =
                      Array.isArray(localAnswer) &&
                      localAnswer.includes(opt.value);
                    return (
                      <label
                        key={opt.id}
                        htmlFor={`checkbox-${opt.id}`}
                        data-testid={`option-${opt.id}`}
                        className={`flex items-center gap-4 p-5 rounded-2xl border cursor-pointer transition-all has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-indigo-500 has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-neutral-950 ${
                          isChecked
                            ? 'bg-indigo-500/10 border-indigo-500/50'
                            : 'bg-neutral-950/50 border-neutral-800 hover:bg-neutral-800/50 hover:border-neutral-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          id={`checkbox-${opt.id}`}
                          checked={isChecked}
                          onChange={() => handleMultipleChoiceToggle(opt.value)}
                          className="sr-only"
                        />
                        <div
                          className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-colors ${
                            isChecked
                              ? 'bg-indigo-500 border-indigo-500'
                              : 'border-neutral-600'
                          }`}
                          aria-hidden="true"
                        >
                          {isChecked && (
                            <CheckCircle2 className="w-4 h-4 text-white" />
                          )}
                        </div>
                        <span className="text-lg font-medium text-neutral-200">
                          {opt.label}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}
          </div>

          {/* VALIDATION ERROR */}
          {validationError && (
            <div
              id={`error-${screen.id}`}
              role="alert"
              aria-live="assertive"
              className="text-rose-400 text-sm font-medium -mt-4"
              data-testid={`error-${screen.id}`}
            >
              {validationError}
            </div>
          )}

          {/* API ERROR */}
          {error && (
            <div
              role="alert"
              aria-live="polite"
              className="text-amber-400 text-sm font-medium -mt-4"
              data-testid="api-error"
            >
              {error}
            </div>
          )}

          {/* INFO SCREEN → Continue button */}
          {screen.type === 'info' && (
            <button
              type="button"
              onClick={handleInfoContinue}
              disabled={isLoading}
              className="mt-4 flex items-center justify-center gap-2 w-full py-4 px-8 bg-indigo-500 hover:bg-indigo-400 disabled:bg-neutral-800 disabled:text-neutral-500 text-white text-lg font-semibold rounded-2xl transition-all shadow-[0_0_20px_rgba(99,102,241,0.2)] hover:shadow-[0_0_30px_rgba(99,102,241,0.4)] disabled:shadow-none outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-neutral-950"
              data-testid="btn-next"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  Get Started <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          )}

          {/* COMPUTED SCREEN → auto-process (show loading) */}
          {screen.type === 'computed' && (
            <div className="flex flex-col items-center gap-4 py-8">
              <Loader2
                className="w-10 h-10 animate-spin text-indigo-500"
                aria-hidden="true"
              />
              <p className="text-neutral-400" aria-live="polite">
                Processing your information...
              </p>
            </div>
          )}

          {/* QUESTION SCREENS → Next button */}
          {(screen.type === 'number' ||
            screen.type === 'single-choice' ||
            screen.type === 'multiple-choice') && (
            <button
              type="submit"
              disabled={isLoading}
              className="mt-4 flex items-center justify-center gap-2 w-full py-4 px-8 bg-indigo-500 hover:bg-indigo-400 disabled:bg-neutral-800 disabled:text-neutral-500 text-white text-lg font-semibold rounded-2xl transition-all shadow-[0_0_20px_rgba(99,102,241,0.2)] hover:shadow-[0_0_30px_rgba(99,102,241,0.4)] disabled:shadow-none outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-neutral-950"
              data-testid="btn-next"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  Continue <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          )}

          {/* TERMINAL SCREEN → Start Over */}
          {screen.type === 'terminal' && (
            <button
              type="button"
              onClick={() => {
                useFormStore.getState().reset();
                window.location.reload();
              }}
              className="mt-4 flex items-center justify-center gap-2 w-full py-4 px-8 bg-neutral-800 hover:bg-neutral-700 text-white text-lg font-semibold rounded-2xl transition-all outline-none focus:ring-2 focus:ring-neutral-500 focus:ring-offset-2 focus:ring-offset-neutral-950"
              data-testid="btn-restart"
            >
              Start Over
            </button>
          )}
        </form>
      </motion.div>
    </AnimatePresence>
  );
}
