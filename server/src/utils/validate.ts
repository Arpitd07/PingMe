import type { z } from 'zod';

import type { Validated } from '../domain/validated.js';

export const validate = <S extends z.ZodType>(
  schema: S,
  input: unknown,
): Validated<{ value: z.output<S> }> => {
  const parsed = schema.safeParse(input ?? {});
  if (parsed.success) return { isValid: true, value: parsed.data };
  const issue = parsed.error.issues[0];
  return {
    isValid: false,
    message: issue ? `${issue.path.join('.')}: ${issue.message}` : 'Invalid input',
    responseData: { outcome: 'invalid-input' },
  };
};
