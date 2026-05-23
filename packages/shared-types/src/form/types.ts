import { z } from 'zod';

export const OptionSchema = z.object({
  id: z.string(),
  label: z.string(),
  value: z.any(),
});

export const ValidationSchema = z.object({
  required: z.boolean().optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  pattern: z.string().optional(),
  customErrorMessage: z.string().optional(),
});

export const ConditionSchema = z.object({
  fieldId: z.string(),
  operator: z.enum(['equals', 'notEquals', 'greaterThan', 'lessThan', 'contains', 'in', 'notIn']),
  value: z.any(),
});

export const BranchSchema = z.object({
  condition: ConditionSchema,
  nextScreenId: z.string(),
});

export const ComputedFieldSchema = z.object({
  type: z.enum(['bmi', 'age', 'evaluation']), 
  dependencies: z.array(z.string()), 
});

export const ScreenTypeSchema = z.enum([
  'info',
  'text',
  'number',
  'single-choice',
  'multiple-choice',
  'computed',
  'terminal',
]);

export const TerminalStateSchema = z.enum([
  'eligible',
  'ineligible',
  'manual-review'
]);

export const ScreenSchema = z.object({
  id: z.string(),
  title: z.string(),
  prompt: z.string().optional(),
  type: ScreenTypeSchema,
  validation: ValidationSchema.optional(),
  options: z.array(OptionSchema).optional(),
  computedField: ComputedFieldSchema.optional(),
  branching: z.array(BranchSchema).optional(),
  next: z.string().optional(), 
  terminalState: TerminalStateSchema.optional(),
});

export const FormSchema = z.object({
  id: z.string(),
  version: z.string(),
  screens: z.array(ScreenSchema),
  initialScreenId: z.string(),
});

export type Option = z.infer<typeof OptionSchema>;
export type Validation = z.infer<typeof ValidationSchema>;
export type Condition = z.infer<typeof ConditionSchema>;
export type Branch = z.infer<typeof BranchSchema>;
export type ComputedField = z.infer<typeof ComputedFieldSchema>;
export type ScreenType = z.infer<typeof ScreenTypeSchema>;
export type TerminalState = z.infer<typeof TerminalStateSchema>;
export type Screen = z.infer<typeof ScreenSchema>;
export type Form = z.infer<typeof FormSchema>;
