import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { AppError } from "../lib/AppError";

type Schemas = { body?: ZodType; query?: ZodType; params?: ZodType };

/**
 * Validates req.body / req.query / req.params with Zod.
 * Parsed values are stored in res.locals.validated (Express 5 makes req.query read-only).
 * req.body is replaced with the parsed body.
 */
export const validate =
  (schemas: Schemas): RequestHandler =>
  (req, res, next) => {
    const validated: Record<string, unknown> = {};

    for (const key of ["body", "query", "params"] as const) {
      const schema = schemas[key];
      if (!schema) continue;

      const result = schema.safeParse(req[key]);
      if (!result.success) {
        return next(
          new AppError(
            400,
            "Validation failed",
            "VALIDATION_ERROR",
            result.error.issues.map((i) => ({
              path: i.path.map(String).join("."),
              message: i.message,
            })),
          ),
        );
      }
      validated[key] = result.data;
      if (key === "body") req.body = result.data;
    }

    res.locals.validated = validated;
    next();
  };
