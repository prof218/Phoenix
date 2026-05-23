import { Form } from './types.js';

export const glp1EligibilityForm: Form = {
  id: 'glp1-eligibility-v1',
  version: '1.0.0',
  initialScreenId: 'age',
  screens: [
    // ─── Screen 1 — Age ───
    {
      id: 'age',
      title: 'What is your age?',
      prompt: 'You must be at least 18 years old to participate in this program.',
      type: 'number',
      validation: { required: true, min: 1, max: 120, customErrorMessage: 'Please enter a valid age.' },
      branching: [
        {
          condition: { fieldId: 'age', operator: 'lessThan', value: 18 },
          nextScreenId: 'terminal-ineligible-underage',
        },
      ],
      next: 'weight',
    },

    // ─── Screen 2 — Weight (kg) ───
    {
      id: 'weight',
      title: 'Enter your weight in kilograms',
      prompt: 'Please enter your current weight in kilograms (kg).',
      type: 'number',
      validation: { required: true, min: 20, max: 300 },
      next: 'height',
    },

    // ─── Screen 3 — Height (cm) ───
    {
      id: 'height',
      title: 'Enter your height in centimeters',
      prompt: 'Please enter your height in centimeters (cm).',
      type: 'number',
      validation: { required: true, min: 100, max: 250 },
      next: 'bmi-computed',
    },

    // ─── Screen 4 — BMI Computation ───
    {
      id: 'bmi-computed',
      title: 'Calculating your BMI',
      prompt: 'We are evaluating your Body Mass Index based on your height and weight.',
      type: 'computed',
      computedField: {
        type: 'bmi',
        dependencies: ['weight', 'height'],
      },
      branching: [
        {
          condition: { fieldId: 'bmi-computed', operator: 'lessThan', value: 25 },
          nextScreenId: 'terminal-ineligible-bmi',
        },
        {
          condition: { fieldId: 'bmi-computed', operator: 'greaterThan', value: 39.9 },
          nextScreenId: 'terminal-review-bmi',
        },
      ],
      next: 'pregnancy',
    },

    // ─── Screen 5 — Pregnancy Status ───
    {
      id: 'pregnancy',
      title: 'Are you currently pregnant?',
      prompt: 'GLP-1 medications are contraindicated during pregnancy.',
      type: 'single-choice',
      options: [
        { id: 'yes', label: 'Yes', value: 'yes' },
        { id: 'no', label: 'No', value: 'no' },
      ],
      validation: { required: true },
      branching: [
        {
          condition: { fieldId: 'pregnancy', operator: 'equals', value: 'yes' },
          nextScreenId: 'terminal-ineligible-pregnancy',
        },
      ],
      next: 'comorbidities',
    },

    // ─── Screen 6 — Comorbid Conditions (Multiple Choice) ───
    {
      id: 'comorbidities',
      title: 'Which chronic conditions have you been diagnosed with?',
      prompt: 'Select all that apply.',
      type: 'multiple-choice',
      options: [
        { id: 'hypertension', label: 'Hypertension', value: 'hypertension' },
        { id: 'dyslipidemia', label: 'Dyslipidemia', value: 'dyslipidemia' },
        { id: 'sleep-apnea', label: 'Sleep Apnea', value: 'sleep_apnea' },
        { id: 'gerd', label: 'GERD', value: 'gerd' },
        { id: 'thyroid', label: 'Thyroid Disorder', value: 'thyroid_disorder' },
        { id: 'none', label: 'None of the above', value: 'none' },
      ],
      validation: { required: true },
      next: 'diabetes',
    },

    // ─── Screen 7 — Diabetes History ───
    {
      id: 'diabetes',
      title: 'Have you ever been diagnosed with diabetes?',
      prompt: 'This includes Type 1 or Type 2 diabetes.',
      type: 'single-choice',
      options: [
        { id: 'yes', label: 'Yes', value: 'yes' },
        { id: 'no', label: 'No', value: 'no' },
      ],
      validation: { required: true },
      branching: [
        {
          condition: { fieldId: 'diabetes', operator: 'equals', value: 'yes' },
          nextScreenId: 'hba1c',
        },
      ],
      next: 'blood-pressure',
    },

    // ─── Screen 8 — Most Recent HbA1c (%) ───
    {
      id: 'hba1c',
      title: 'Enter your latest HbA1c (%) result',
      prompt: 'Please provide your most recent HbA1c percentage.',
      type: 'number',
      validation: { required: true, min: 3, max: 15 },
      branching: [
        {
          condition: { fieldId: 'hba1c', operator: 'greaterThan', value: 9.0 },
          nextScreenId: 'terminal-ineligible-hba1c',
        },
      ],
      next: 'blood-pressure',
    },

    // ─── Screen 9 — Blood Pressure Categories (Multiple Choice) ───
    {
      id: 'blood-pressure',
      title: 'Check all that apply based on your most recent blood pressure reading',
      prompt: 'Select the category that best describes your most recent blood pressure.',
      type: 'multiple-choice',
      options: [
        { id: 'bp-normal', label: 'Normal (< 120/80)', value: 'normal' },
        { id: 'bp-elevated', label: 'Elevated (120–129 / <80)', value: 'elevated' },
        { id: 'bp-stage1', label: 'Stage 1 Hypertension (130–139 / 80–89)', value: 'stage_1' },
        { id: 'bp-stage2', label: 'Stage 2 Hypertension (≥140 / ≥90)', value: 'stage_2' },
        { id: 'bp-crisis', label: 'Hypertensive Crisis (>180 / >120)', value: 'crisis' },
      ],
      validation: { required: true },
      next: 'medications',
    },

    // ─── Screen 10 — Current Medications (Multiple Choice) ───
    {
      id: 'medications',
      title: 'Which medications are you currently prescribed?',
      prompt: 'Select all that apply.',
      type: 'multiple-choice',
      options: [
        { id: 'med-ace', label: 'ACE inhibitors', value: 'ace_inhibitors' },
        { id: 'med-beta', label: 'Beta blockers', value: 'beta_blockers' },
        { id: 'med-statins', label: 'Statins', value: 'statins' },
        { id: 'med-thyroid', label: 'Thyroid medication', value: 'thyroid_medication' },
        { id: 'med-glp1', label: 'GLP-1 receptor agonist', value: 'glp1_agonist' },
        { id: 'med-none', label: 'None of the above', value: 'none' },
      ],
      validation: { required: true },
      branching: [
        {
          condition: { fieldId: 'medications', operator: 'contains', value: 'glp1_agonist' },
          nextScreenId: 'terminal-review-glp1',
        },
      ],
      next: 'smoking',
    },

    // ─── Screen 11 — Smoking Status ───
    {
      id: 'smoking',
      title: 'Do you currently smoke tobacco?',
      prompt: 'Please indicate your current smoking status.',
      type: 'single-choice',
      options: [
        { id: 'smoke-yes', label: 'Yes', value: 'yes' },
        { id: 'smoke-no', label: 'No', value: 'no' },
      ],
      validation: { required: true },
      next: 'alcohol',
    },

    // ─── Screen 12 — Alcohol Use Frequency ───
    {
      id: 'alcohol',
      title: 'How often do you consume alcohol?',
      prompt: 'Select the option that best describes your alcohol consumption.',
      type: 'single-choice',
      options: [
        { id: 'alc-never', label: 'Never', value: 'never' },
        { id: 'alc-monthly', label: 'Monthly', value: 'monthly' },
        { id: 'alc-weekly', label: 'Weekly', value: 'weekly' },
        { id: 'alc-daily', label: 'Daily', value: 'daily' },
      ],
      validation: { required: true },
      next: 'activity',
    },

    // ─── Screen 13 — Physical Activity Level ───
    {
      id: 'activity',
      title: 'How would you describe your typical activity level?',
      prompt: 'Select the option that best describes your physical activity.',
      type: 'single-choice',
      options: [
        { id: 'act-sedentary', label: 'Sedentary', value: 'sedentary' },
        { id: 'act-light', label: 'Light (1–2x/week)', value: 'light' },
        { id: 'act-moderate', label: 'Moderate (3–4x/week)', value: 'moderate' },
        { id: 'act-vigorous', label: 'Vigorous (5+/week)', value: 'vigorous' },
      ],
      validation: { required: true },
      next: 'diet',
    },

    // ─── Screen 14 — Dietary Habits (Multiple Choice) ───
    {
      id: 'diet',
      title: 'Which best describes your diet?',
      prompt: 'Select all that apply.',
      type: 'multiple-choice',
      options: [
        { id: 'diet-sugar', label: 'High sugar intake', value: 'high_sugar' },
        { id: 'diet-processed', label: 'High processed foods', value: 'high_processed' },
        { id: 'diet-sugary-drinks', label: 'Frequent sugary beverages', value: 'sugary_beverages' },
        { id: 'diet-fiber', label: 'High fiber diet', value: 'high_fiber' },
        { id: 'diet-balanced', label: 'Balanced diet', value: 'balanced' },
      ],
      validation: { required: true },
      next: 'evaluation',
    },

    // ─── Screen 15 — Final Evaluation ───
    {
      id: 'evaluation',
      title: 'Your Eligibility Result',
      type: 'computed',
      computedField: {
        type: 'evaluation',
        dependencies: [
          'age', 'weight', 'height', 'bmi-computed', 'pregnancy',
          'comorbidities', 'diabetes', 'hba1c', 'blood-pressure',
          'medications', 'smoking', 'alcohol', 'activity', 'diet',
        ],
      },
      next: undefined,
    },

    // ─── Terminal States ───
    {
      id: 'terminal-ineligible-underage',
      title: 'Not Eligible',
      prompt: 'Unfortunately, you must be 18 or older to qualify for this GLP-1 program.',
      type: 'terminal',
      terminalState: 'ineligible',
    },
    {
      id: 'terminal-ineligible-bmi',
      title: 'Not Eligible',
      prompt: 'Based on your BMI, you do not meet the minimum criteria (BMI ≥ 25) for GLP-1 medications.',
      type: 'terminal',
      terminalState: 'ineligible',
    },
    {
      id: 'terminal-review-bmi',
      title: 'Clinical Review Required',
      prompt: 'Your BMI is ≥ 40, which requires a detailed review by our medical team before prescribing GLP-1 medications.',
      type: 'terminal',
      terminalState: 'manual-review',
    },
    {
      id: 'terminal-ineligible-pregnancy',
      title: 'Not Eligible',
      prompt: 'GLP-1 medications are contraindicated during pregnancy. Please consult your healthcare provider.',
      type: 'terminal',
      terminalState: 'ineligible',
    },
    {
      id: 'terminal-ineligible-hba1c',
      title: 'Not Eligible',
      prompt: 'Your HbA1c level indicates uncontrolled diabetes (> 9.0%). Please work with your physician to stabilize your levels before considering GLP-1 therapy.',
      type: 'terminal',
      terminalState: 'ineligible',
    },
    {
      id: 'terminal-review-glp1',
      title: 'Clinical Review Required',
      prompt: 'You are already taking a GLP-1 receptor agonist. Our medical team will review your profile to determine if adjustments are appropriate.',
      type: 'terminal',
      terminalState: 'manual-review',
    },
    {
      id: 'terminal-eligible',
      title: 'Congratulations — You Are Eligible!',
      prompt: 'Based on your answers, you are initially eligible for a GLP-1 prescription. Let\'s proceed to the next steps of your consultation.',
      type: 'terminal',
      terminalState: 'eligible',
    },
    {
      id: 'terminal-review',
      title: 'Clinical Review Required',
      prompt: 'Based on your answers, your profile requires a detailed review by our medical team to determine if a GLP-1 prescription is appropriate for you.',
      type: 'terminal',
      terminalState: 'manual-review',
    },
    {
      id: 'terminal-ineligible-evaluation',
      title: 'Not Eligible',
      prompt: 'Based on a full review of your answers, you do not currently meet the criteria for GLP-1 therapy. Please consult your healthcare provider for guidance.',
      type: 'terminal',
      terminalState: 'ineligible',
    },
  ],
};
