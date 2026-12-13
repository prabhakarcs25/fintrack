import type { ErrorRequestHandler, RequestHandler } from "express";
import { AppError } from "../lib/AppError";
import { logger } from "../lib/logger";
import { env } from "../config/env";

export const notFound: RequestHandler = (req, _res, next) => {
  next(AppError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const appError = err instanceof AppError ? err : null;
  const httpStatus = typeof err?.status === "number" ? err.status : undefined;
  const status = appError?.statusCode ?? httpStatus ?? 500;

  if (status >= 500) {
    logger.error({ err, path: req.originalUrl }, "Unhandled error");
  }

  const message = appError
    ? appError.message
    : status < 500
      ? String(err?.message ?? "Bad request")
      : "Something went wrong";

  res.status(status).json({
    error: {
      code: appError?.code ?? (status < 500 ? "BAD_REQUEST" : "INTERNAL_ERROR"),
      message,
      ...(appError?.details ? { details: appError.details } : {}),
      ...(env.NODE_ENV !== "production" && status >= 500 ? { stack: err?.stack } : {}),
    },
  });
};
