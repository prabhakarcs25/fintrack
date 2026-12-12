import type { RequestHandler } from "express";
import { AppError } from "../lib/AppError";
import { verifyAccessToken } from "../lib/tokens";

// On success, the user id is available as res.locals.userId
export const requireAuth: RequestHandler = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return next(AppError.unauthorized("Missing access token"));
  }
  try {
    res.locals.userId = await verifyAccessToken(header.slice(7));
    next();
  } catch {
    next(AppError.unauthorized("Invalid or expired access token"));
  }
};
