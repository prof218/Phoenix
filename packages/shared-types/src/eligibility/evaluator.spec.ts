import { describe, it, expect } from 'vitest';
import { evaluateEligibility, PatientAnswers } from './evaluator';

describe('evaluateEligibility()', () => {
  const getBaseAnswers = (): PatientAnswers => ({
    age: 30,
    bmi: 30,
    isPregnant: false,
    isTakingGlp1: false,
    hasDiabetes: false,
    hypertensionStage: 'None',
    comorbiditiesCount: 1,
    activityLevel: 'Active',
    dietSugarLevel: 'Low',
    alcoholConsumption: 'None',
    riskFactorsLevel: 'Low',
  });

  describe('Edge cases', () => {
    it('returns Ineligible for negative age', () => {
      const answers = getBaseAnswers();
      answers.age = -5;
      expect(evaluateEligibility(answers)).toBe('Ineligible');
    });

    it('returns Ineligible for negative or zero BMI', () => {
      const answers = getBaseAnswers();
      answers.bmi = 0;
      expect(evaluateEligibility(answers)).toBe('Ineligible');
      
      answers.bmi = -10;
      expect(evaluateEligibility(answers)).toBe('Ineligible');
    });

    it('returns Ineligible for negative comorbidities', () => {
      const answers = getBaseAnswers();
      answers.comorbiditiesCount = -1;
      expect(evaluateEligibility(answers)).toBe('Ineligible');
    });
  });

  describe('Immediate Ineligibility', () => {
    it('returns Ineligible if age < 18', () => {
      const answers = getBaseAnswers();
      answers.age = 17;
      expect(evaluateEligibility(answers)).toBe('Ineligible');
    });

    it('returns Ineligible if BMI < 25', () => {
      const answers = getBaseAnswers();
      answers.bmi = 24.9;
      expect(evaluateEligibility(answers)).toBe('Ineligible');
    });

    it('returns Ineligible if pregnant', () => {
      const answers = getBaseAnswers();
      answers.isPregnant = true;
      expect(evaluateEligibility(answers)).toBe('Ineligible');
    });

    it('returns Ineligible if HbA1c > 9', () => {
      const answers = getBaseAnswers();
      answers.hba1c = 9.1;
      expect(evaluateEligibility(answers)).toBe('Ineligible');
    });
    
    it('does not return Ineligible if HbA1c <= 9', () => {
      const answers = getBaseAnswers();
      answers.hba1c = 9.0;
      expect(evaluateEligibility(answers)).toBe('Eligible');
    });

  });

  describe('GLP-1 Already on Therapy', () => {
    it('routes users already taking a GLP-1 agonist to Clinical Review (WRITEUP §3)', () => {
      const answers = getBaseAnswers();
      answers.isTakingGlp1 = true;
      expect(evaluateEligibility(answers)).toBe('Requires Clinical Review');
    });
  });

  describe('Clinical Review', () => {
    it('requires review if age > 75', () => {
      const answers = getBaseAnswers();
      answers.age = 76;
      expect(evaluateEligibility(answers)).toBe('Requires Clinical Review');
    });

    it('requires review if BMI >= 40', () => {
      const answers = getBaseAnswers();
      answers.bmi = 40.0;
      expect(evaluateEligibility(answers)).toBe('Requires Clinical Review');
      
      answers.bmi = 45;
      expect(evaluateEligibility(answers)).toBe('Requires Clinical Review');
    });

    it('requires review if Stage 2 Hypertension AND Diabetes', () => {
      const answers = getBaseAnswers();
      answers.hypertensionStage = 'Stage 2';
      answers.hasDiabetes = true;
      expect(evaluateEligibility(answers)).toBe('Requires Clinical Review');
    });

    it('does NOT require review if Stage 2 Hypertension but NO Diabetes', () => {
      const answers = getBaseAnswers();
      answers.hypertensionStage = 'Stage 2';
      answers.hasDiabetes = false;
      expect(evaluateEligibility(answers)).toBe('Eligible');
    });

    it('requires review if Hypertensive Crisis', () => {
      const answers = getBaseAnswers();
      answers.hypertensionStage = 'Crisis';
      expect(evaluateEligibility(answers)).toBe('Requires Clinical Review');
    });

    it('requires review if 3 or more comorbidities', () => {
      const answers = getBaseAnswers();
      answers.comorbiditiesCount = 3;
      expect(evaluateEligibility(answers)).toBe('Requires Clinical Review');
      
      answers.comorbiditiesCount = 5;
      expect(evaluateEligibility(answers)).toBe('Requires Clinical Review');
    });
  });

  describe('Optional Review Rules', () => {
    it('requires review if Stage 1 Hypertension + Sedentary + High sugar diet', () => {
      const answers = getBaseAnswers();
      answers.hypertensionStage = 'Stage 1';
      answers.activityLevel = 'Sedentary';
      answers.dietSugarLevel = 'High';
      expect(evaluateEligibility(answers)).toBe('Requires Clinical Review');
    });

    it('does NOT require review if missing one of the criteria for Stage 1 rule', () => {
      const answers = getBaseAnswers();
      answers.hypertensionStage = 'Stage 1';
      answers.activityLevel = 'Active'; // Differs
      answers.dietSugarLevel = 'High';
      expect(evaluateEligibility(answers)).toBe('Eligible');
    });

    it('requires review if Daily alcohol + Moderate risk factors', () => {
      const answers = getBaseAnswers();
      answers.alcoholConsumption = 'Daily';
      answers.riskFactorsLevel = 'Moderate';
      expect(evaluateEligibility(answers)).toBe('Requires Clinical Review');
    });

    it('requires review if Daily alcohol + High risk factors', () => {
      const answers = getBaseAnswers();
      answers.alcoholConsumption = 'Daily';
      answers.riskFactorsLevel = 'High';
      expect(evaluateEligibility(answers)).toBe('Requires Clinical Review');
    });

    it('does NOT require review if Daily alcohol + Low risk factors', () => {
      const answers = getBaseAnswers();
      answers.alcoholConsumption = 'Daily';
      answers.riskFactorsLevel = 'Low';
      expect(evaluateEligibility(answers)).toBe('Eligible');
    });
  });

  describe('Conflicting Data and Priorities', () => {
    it('returns Ineligible when patient has both immediate rejection and clinical review criteria', () => {
      const answers = getBaseAnswers();
      answers.age = 16; // Immediate rejection
      answers.bmi = 45; // Clinical review
      expect(evaluateEligibility(answers)).toBe('Ineligible');
    });

    it('returns Ineligible when pregnant but meets other clinical review criteria', () => {
      const answers = getBaseAnswers();
      answers.isPregnant = true; // Immediate rejection
      answers.comorbiditiesCount = 4; // Clinical review
      expect(evaluateEligibility(answers)).toBe('Ineligible');
    });

    it('returns Ineligible when age < 18 even if they are perfectly healthy otherwise', () => {
      const answers = getBaseAnswers();
      answers.age = 15;
      expect(evaluateEligibility(answers)).toBe('Ineligible');
    });
  });

  describe('Default Eligibility', () => {
    it('returns Eligible for a perfectly healthy candidate meeting base criteria', () => {
      const answers = getBaseAnswers();
      expect(evaluateEligibility(answers)).toBe('Eligible');
    });
  });
});
