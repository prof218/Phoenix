import { describe, it, expect } from 'vitest';
import { glp1EligibilityForm } from './schema';
import { FormSchema, ScreenSchema } from './types';
import { getNextScreenId, computeField, mapAnswersToPatientAnswers } from './utils';

describe('Form Engine Logic', () => {
  describe('Schema Validation', () => {
    it('should pass Zod validation for the full form schema', () => {
      const result = FormSchema.safeParse(glp1EligibilityForm);
      expect(result.success).toBe(true);
      if (!result.success) {
        console.error(result.error);
      }
    });

    it('should have no broken nextScreenId links', () => {
      const screenIds = new Set(glp1EligibilityForm.screens.map((s) => s.id));
      
      glp1EligibilityForm.screens.forEach((screen) => {
        if (screen.next) {
          expect(screenIds.has(screen.next)).toBe(true);
        }
        if (screen.branching) {
          screen.branching.forEach((branch) => {
            expect(screenIds.has(branch.nextScreenId)).toBe(true);
          });
        }
      });
    });
  });

  describe('getNextScreenId', () => {
    it('should follow default next when no branching exists', () => {
      const weightScreen = glp1EligibilityForm.screens.find(s => s.id === 'weight')!;
      const next = getNextScreenId(weightScreen, { weight: 90 });
      expect(next).toBe('height');
    });

    it('should follow branching logic when condition is met', () => {
      const ageScreen = glp1EligibilityForm.screens.find(s => s.id === 'age')!;
      // Age < 18 goes to terminal
      const nextUnderage = getNextScreenId(ageScreen, { age: 16 });
      expect(nextUnderage).toBe('terminal-ineligible-underage');

      // Age >= 18 goes to weight
      const nextAdult = getNextScreenId(ageScreen, { age: 30 });
      expect(nextAdult).toBe('weight');
    });

    it('should handle complex multiple-choice branching (contains)', () => {
      const medsScreen = glp1EligibilityForm.screens.find(s => s.id === 'medications')!;
      
      const nextGlp1 = getNextScreenId(medsScreen, { medications: ['glp1_agonist', 'statins'] });
      expect(nextGlp1).toBe('terminal-review-glp1');

      const nextNone = getNextScreenId(medsScreen, { medications: ['none'] });
      expect(nextNone).toBe('smoking');
    });
  });

  describe('computeField', () => {
    it('should correctly compute BMI', () => {
      const bmiScreen = glp1EligibilityForm.screens.find(s => s.id === 'bmi-computed')!;
      expect(bmiScreen.type).toBe('computed');
      
      if (bmiScreen.type === 'computed') {
        const bmi = computeField(bmiScreen, { weight: 100, height: 200 });
        expect(bmi).toBe(25); // 100 / (2*2)
      }
    });
  });

  describe('mapAnswersToPatientAnswers', () => {
    it('should correctly map raw answers to structured patient data', () => {
      const answers = {
        age: 45,
        weight: 100,
        height: 180,
        'bmi-computed': 30.86,
        pregnancy: 'no',
        diabetes: 'no',
        'blood-pressure': ['normal'],
        medications: ['none'],
        smoking: 'no',
        alcohol: 'monthly',
        activity: 'moderate',
        diet: ['balanced']
      };

      const patient = mapAnswersToPatientAnswers(answers);
      
      expect(patient.age).toBe(45);
      expect(patient.bmi).toBe(30.86);
      expect(patient.isPregnant).toBe(false);
      expect(patient.hasDiabetes).toBe(false);
      expect(patient.hypertensionStage).toBe('None');
    });

    it('should prioritize the most severe blood pressure category', () => {
      const answers = {
        'blood-pressure': ['normal', 'crisis']
      };
      const patient = mapAnswersToPatientAnswers(answers);
      expect(patient.hypertensionStage).toBe('Crisis');
    });
  });
});
