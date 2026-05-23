import { z } from 'zod';

export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string().min(2),
  createdAt: z.date(),
});

export type User = z.infer<typeof UserSchema>;

export const EligibilityRequestSchema = z.object({
  age: z.number().min(18),
  bmi: z.number().min(10),
  hasConditions: z.boolean(),
});

export type EligibilityRequest = z.infer<typeof EligibilityRequestSchema>;

export * from './form/types.js';
export * from './form/schema.js';
export * from './form/utils.js';
export * from './eligibility/evaluator.js';
