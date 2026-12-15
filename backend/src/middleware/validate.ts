import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';

type Target = 'body' | 'query' | 'params';

export function validate(schema: ZodSchema, target: Target = 'body') {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req[target]);
      // Replace with parsed (coerced) values
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (req as unknown as Record<string, unknown>)[target] = parsed;
      next();
    } catch (err) {
      next(err);
    }
  };
}
