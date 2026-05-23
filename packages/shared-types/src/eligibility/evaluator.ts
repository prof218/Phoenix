export interface PatientAnswers {
  age: number;
  bmi: number;
  isPregnant: boolean;
  hba1c?: number;
  isTakingGlp1: boolean;
  
  hasDiabetes: boolean;
  hypertensionStage?: 'None' | 'Stage 1' | 'Stage 2' | 'Crisis';
  comorbiditiesCount: number;
  
  activityLevel?: 'Sedentary' | 'Moderate' | 'Active';
  dietSugarLevel?: 'Low' | 'Moderate' | 'High';
  alcoholConsumption?: 'None' | 'Occasional' | 'Daily';
  riskFactorsLevel?: 'Low' | 'Moderate' | 'High';
}

export type EligibilityStatus = 'Eligible' | 'Ineligible' | 'Requires Clinical Review';

/**
 * PURE FUNCTION: Evaluates patient eligibility based on specific rules.
 * Deterministic and stateless.
 */
export const evaluateEligibility = (answers: PatientAnswers): EligibilityStatus => {
  // Edge cases / Invalid values
  if (answers.age < 0 || answers.bmi <= 0 || answers.comorbiditiesCount < 0) {
    return 'Ineligible';
  }

  // 1. Immediate Ineligibility
  if (answers.age < 18) return 'Ineligible';
  if (answers.bmi < 25) return 'Ineligible';
  if (answers.isPregnant) return 'Ineligible';
  if (answers.hba1c !== undefined && answers.hba1c > 9) return 'Ineligible';

  // 2. Clinical Review
  if (answers.isTakingGlp1) return 'Requires Clinical Review';
  if (answers.age > 75) return 'Requires Clinical Review';
  if (answers.bmi >= 40) return 'Requires Clinical Review';
  if (answers.hypertensionStage === 'Stage 2' && answers.hasDiabetes) return 'Requires Clinical Review';
  if (answers.hypertensionStage === 'Crisis') return 'Requires Clinical Review';
  if (answers.comorbiditiesCount >= 3) return 'Requires Clinical Review';

  // 3. Optional Review (Treat as Requires Clinical Review)
  if (
    answers.hypertensionStage === 'Stage 1' &&
    answers.activityLevel === 'Sedentary' &&
    answers.dietSugarLevel === 'High'
  ) {
    return 'Requires Clinical Review';
  }

  if (
    answers.alcoholConsumption === 'Daily' &&
    (answers.riskFactorsLevel === 'Moderate' || answers.riskFactorsLevel === 'High')
  ) {
    return 'Requires Clinical Review';
  }

  // 4. Default
  return 'Eligible';
};
