import { Condition, Screen } from './types.js';
import { evaluateEligibility, PatientAnswers } from '../eligibility/evaluator.js';

export const evaluateCondition = (condition: Condition, state: Record<string, any>): boolean => {
  const { fieldId, operator, value } = condition;
  const fieldValue = state[fieldId];

  if (fieldValue === undefined || fieldValue === null) return false;

  switch (operator) {
    case 'equals':
      return fieldValue === value;
    case 'notEquals':
      return fieldValue !== value;
    case 'greaterThan':
      return fieldValue > value;
    case 'lessThan':
      return fieldValue < value;
    case 'contains':
      if (Array.isArray(fieldValue)) {
        return fieldValue.includes(value);
      }
      return typeof fieldValue === 'string' && fieldValue.includes(value);
    case 'in':
      return Array.isArray(value) && value.includes(fieldValue);
    case 'notIn':
      return Array.isArray(value) && !value.includes(fieldValue);
    default:
      return false;
  }
};

export const getNextScreenId = (currentScreen: Screen, state: Record<string, any>): string | null => {
  if (currentScreen.type === 'terminal') {
    return null;
  }

  if (currentScreen.branching && currentScreen.branching.length > 0) {
    for (const branch of currentScreen.branching) {
      if (evaluateCondition(branch.condition, state)) {
        return branch.nextScreenId;
      }
    }
  }

  return currentScreen.next || null;
};

/**
 * Computes a field value based on the screen's computedField config.
 * 
 * For BMI: uses METRIC formula → weight(kg) / (height(cm) / 100)²
 * For evaluation: runs the full eligibility evaluator against all answers
 */
export const computeField = (screen: Screen, state: Record<string, any>): any => {
  if (screen.type !== 'computed' || !screen.computedField) {
    return null;
  }

  const { type, dependencies } = screen.computedField;
  
  if (type === 'bmi') {
    const weightKg = state[dependencies[0]]; // weight in kg
    const heightCm = state[dependencies[1]]; // height in cm
    
    if (weightKg && heightCm) {
      const heightM = heightCm / 100;
      const bmi = weightKg / (heightM * heightM);
      return Math.round(bmi * 10) / 10;
    }
  }

  if (type === 'evaluation') {
    return runFinalEvaluation(state);
  }
  
  return null;
};

/**
 * Maps raw form answers into the PatientAnswers shape expected by the evaluator.
 * This is the bridge between the dynamic form state and the pure eligibility function.
 */
export const mapAnswersToPatientAnswers = (state: Record<string, any>): PatientAnswers => {
  const comorbidities: string[] = state['comorbidities'] || [];
  const comorbiditiesCount = comorbidities.includes('none') ? 0 : comorbidities.length;

  const bpSelections: string[] = state['blood-pressure'] || [];
  let hypertensionStage: PatientAnswers['hypertensionStage'] = 'None';
  if (bpSelections.includes('crisis')) hypertensionStage = 'Crisis';
  else if (bpSelections.includes('stage_2')) hypertensionStage = 'Stage 2';
  else if (bpSelections.includes('stage_1')) hypertensionStage = 'Stage 1';

  const medications: string[] = state['medications'] || [];
  const isTakingGlp1 = medications.includes('glp1_agonist');

  const activityValue = state['activity'];
  let activityLevel: PatientAnswers['activityLevel'] = 'Moderate';
  if (activityValue === 'sedentary') activityLevel = 'Sedentary';
  else if (activityValue === 'light') activityLevel = 'Sedentary'; // Light ≈ Sedentary for risk
  else if (activityValue === 'vigorous') activityLevel = 'Active';

  const dietSelections: string[] = state['diet'] || [];
  let dietSugarLevel: PatientAnswers['dietSugarLevel'] = 'Low';
  if (dietSelections.includes('high_sugar') || dietSelections.includes('sugary_beverages')) {
    dietSugarLevel = 'High';
  } else if (dietSelections.includes('high_processed')) {
    dietSugarLevel = 'Moderate';
  }

  const alcoholValue = state['alcohol'];
  let alcoholConsumption: PatientAnswers['alcoholConsumption'] = 'None';
  if (alcoholValue === 'daily') alcoholConsumption = 'Daily';
  else if (alcoholValue === 'weekly' || alcoholValue === 'monthly') alcoholConsumption = 'Occasional';

  // Determine risk factors level based on comorbidities + BP + smoking
  let riskFactorsLevel: PatientAnswers['riskFactorsLevel'] = 'Low';
  const riskScore = comorbiditiesCount 
    + (state['smoking'] === 'yes' ? 1 : 0) 
    + (bpSelections.includes('stage_2') || bpSelections.includes('crisis') ? 1 : 0);
  if (riskScore >= 3) riskFactorsLevel = 'High';
  else if (riskScore >= 1) riskFactorsLevel = 'Moderate';

  return {
    age: Number(state['age']) || 0,
    bmi: Number(state['bmi-computed']) || 0,
    isPregnant: state['pregnancy'] === 'yes',
    hba1c: state['hba1c'] !== undefined ? Number(state['hba1c']) : undefined,
    isTakingGlp1,
    hasDiabetes: state['diabetes'] === 'yes',
    hypertensionStage,
    comorbiditiesCount,
    activityLevel,
    dietSugarLevel,
    alcoholConsumption,
    riskFactorsLevel,
  };
};

/**
 * Runs final evaluation and returns the terminal screen ID.
 */
export const runFinalEvaluation = (state: Record<string, any>): string => {
  const patientAnswers = mapAnswersToPatientAnswers(state);
  const result = evaluateEligibility(patientAnswers);

  switch (result) {
    case 'Eligible':
      return 'terminal-eligible';
    case 'Requires Clinical Review':
      return 'terminal-review';
    case 'Ineligible':
    default:
      return 'terminal-ineligible-evaluation';
  }
};
