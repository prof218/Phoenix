import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { evaluateEligibility, PatientAnswers, EligibilityStatus } from './evaluator';

const VALID_STATUSES: EligibilityStatus[] = ['Eligible', 'Ineligible', 'Requires Clinical Review'];

const patientAnswersArb: fc.Arbitrary<PatientAnswers> = fc.record({
  age: fc.integer({ min: 0, max: 120 }),
  bmi: fc.float({ min: Math.fround(0.1), max: 80, noNaN: true }),
  isPregnant: fc.boolean(),
  hba1c: fc.option(fc.float({ min: 3, max: 15, noNaN: true }), { nil: undefined }),
  isTakingGlp1: fc.boolean(),
  hasDiabetes: fc.boolean(),
  hypertensionStage: fc.constantFrom('None' as const, 'Stage 1' as const, 'Stage 2' as const, 'Crisis' as const),
  comorbiditiesCount: fc.integer({ min: 0, max: 5 }),
  activityLevel: fc.constantFrom('Sedentary' as const, 'Moderate' as const, 'Active' as const),
  dietSugarLevel: fc.constantFrom('Low' as const, 'Moderate' as const, 'High' as const),
  alcoholConsumption: fc.constantFrom('None' as const, 'Occasional' as const, 'Daily' as const),
  riskFactorsLevel: fc.constantFrom('Low' as const, 'Moderate' as const, 'High' as const),
});

const hasImmediateIneligibility = (a: PatientAnswers): boolean =>
  a.age < 0 ||
  a.bmi <= 0 ||
  a.comorbiditiesCount < 0 ||
  a.age < 18 ||
  a.bmi < 25 ||
  a.isPregnant ||
  (a.hba1c !== undefined && a.hba1c > 9);

describe('evaluateEligibility — property-based invariants', () => {
  it('always returns one of the three valid status literals', () => {
    fc.assert(
      fc.property(patientAnswersArb, (answers) => {
        const result = evaluateEligibility(answers);
        expect(VALID_STATUSES).toContain(result);
      }),
    );
  });

  it('is deterministic — same input yields same output', () => {
    fc.assert(
      fc.property(patientAnswersArb, (answers) => {
        expect(evaluateEligibility(answers)).toBe(evaluateEligibility(answers));
      }),
    );
  });

  it('never throws on any well-typed input', () => {
    fc.assert(
      fc.property(patientAnswersArb, (answers) => {
        expect(() => evaluateEligibility(answers)).not.toThrow();
      }),
    );
  });

  describe('Ineligibility dominance — these conditions always win', () => {
    it('pregnant patient is ALWAYS Ineligible, regardless of all other fields', () => {
      fc.assert(
        fc.property(patientAnswersArb, (answers) => {
          answers.isPregnant = true;
          expect(evaluateEligibility(answers)).toBe('Ineligible');
        }),
      );
    });

    it('age < 18 is ALWAYS Ineligible, regardless of all other fields', () => {
      fc.assert(
        fc.property(patientAnswersArb, fc.integer({ min: 0, max: 17 }), (answers, age) => {
          answers.age = age;
          expect(evaluateEligibility(answers)).toBe('Ineligible');
        }),
      );
    });

    it('BMI in (0, 25) is ALWAYS Ineligible, regardless of all other fields', () => {
      fc.assert(
        fc.property(patientAnswersArb, fc.float({ min: Math.fround(0.1), max: Math.fround(24.99), noNaN: true }), (answers, bmi) => {
          answers.bmi = bmi;
          expect(evaluateEligibility(answers)).toBe('Ineligible');
        }),
      );
    });

    it('HbA1c > 9 is Ineligible when no earlier ineligibility rule fires', () => {
      fc.assert(
        fc.property(
          patientAnswersArb,
          fc.float({ min: Math.fround(9.01), max: 15, noNaN: true }),
          (answers, hba1c) => {
            // Strip earlier immediate-ineligibility triggers so HbA1c is the deciding rule
            answers.age = 30;
            answers.bmi = 30;
            answers.isPregnant = false;
            answers.hba1c = hba1c;
            expect(evaluateEligibility(answers)).toBe('Ineligible');
          },
        ),
      );
    });
  });

  describe('Clinical Review rules — fire when no Ineligibility rule does', () => {
    it('isTakingGlp1 routes to Clinical Review when not Ineligible (WRITEUP §3, defense-in-depth)', () => {
      fc.assert(
        fc.property(patientAnswersArb, (answers) => {
          answers.isTakingGlp1 = true;
          fc.pre(!hasImmediateIneligibility(answers));
          expect(evaluateEligibility(answers)).toBe('Requires Clinical Review');
        }),
      );
    });

    it('age > 75 routes to Clinical Review when not Ineligible', () => {
      fc.assert(
        fc.property(patientAnswersArb, fc.integer({ min: 76, max: 120 }), (answers, age) => {
          answers.age = age;
          answers.isPregnant = false;
          answers.bmi = 30;
          answers.hba1c = undefined;
          expect(evaluateEligibility(answers)).toBe('Requires Clinical Review');
        }),
      );
    });

    it('BMI ≥ 40 routes to Clinical Review when not Ineligible', () => {
      fc.assert(
        fc.property(patientAnswersArb, fc.float({ min: 40, max: 80, noNaN: true }), (answers, bmi) => {
          answers.bmi = bmi;
          answers.age = 30;
          answers.isPregnant = false;
          answers.hba1c = undefined;
          expect(evaluateEligibility(answers)).toBe('Requires Clinical Review');
        }),
      );
    });

    it('Hypertensive Crisis routes to Clinical Review when not Ineligible and not on GLP-1', () => {
      fc.assert(
        fc.property(patientAnswersArb, (answers) => {
          answers.hypertensionStage = 'Crisis';
          answers.age = 30;
          answers.bmi = 30;
          answers.isPregnant = false;
          answers.hba1c = undefined;
          answers.isTakingGlp1 = false;
          // Ensure no comorbidities-count rule overrides
          if (answers.age > 75 || answers.bmi >= 40 || answers.comorbiditiesCount >= 3) {
            // result is still Clinical Review (same bucket), assertion holds
          }
          expect(evaluateEligibility(answers)).toBe('Requires Clinical Review');
        }),
      );
    });

    it('≥ 3 comorbidities routes to Clinical Review when not Ineligible and no earlier review rule', () => {
      fc.assert(
        fc.property(patientAnswersArb, fc.integer({ min: 3, max: 5 }), (answers, count) => {
          answers.comorbiditiesCount = count;
          answers.age = 30;
          answers.bmi = 30;
          answers.isPregnant = false;
          answers.hba1c = undefined;
          answers.isTakingGlp1 = false;
          answers.hypertensionStage = 'None';
          expect(evaluateEligibility(answers)).toBe('Requires Clinical Review');
        }),
      );
    });
  });

  describe('Monotonicity — adding risk never improves the outcome', () => {
    it('flipping isPregnant from false to true never improves the outcome', () => {
      // Outcome ranking: Eligible < Requires Clinical Review < Ineligible (in severity)
      const severity = (s: EligibilityStatus): number =>
        s === 'Eligible' ? 0 : s === 'Requires Clinical Review' ? 1 : 2;

      fc.assert(
        fc.property(patientAnswersArb, (answers) => {
          const without = { ...answers, isPregnant: false };
          const withPregnancy = { ...answers, isPregnant: true };
          expect(severity(evaluateEligibility(withPregnancy))).toBeGreaterThanOrEqual(
            severity(evaluateEligibility(without)),
          );
        }),
      );
    });

    it('flipping isTakingGlp1 from false to true never improves the outcome', () => {
      const severity = (s: EligibilityStatus): number =>
        s === 'Eligible' ? 0 : s === 'Requires Clinical Review' ? 1 : 2;

      fc.assert(
        fc.property(patientAnswersArb, (answers) => {
          const without = { ...answers, isTakingGlp1: false };
          const withGlp1 = { ...answers, isTakingGlp1: true };
          expect(severity(evaluateEligibility(withGlp1))).toBeGreaterThanOrEqual(
            severity(evaluateEligibility(without)),
          );
        }),
      );
    });
  });
});
