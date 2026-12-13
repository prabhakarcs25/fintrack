import { Router } from "express";
import rateLimit from "express-rate-limit";
import { changePasswordSchema, loginSchema, registerSchema } from "@fintrack/shared";
import { env } from "../../config/env";
import { requireAuth } from "../../middleware/requireAuth";
import { validate } from "../../middleware/validate";
import * as controller from "./auth.controller";

// Stricter limit against password guessing
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  skip: () => env.NODE_ENV === "test",
  message: { error: { code: "TOO_MANY_REQUESTS", message: "Too many attempts, try again later" } },
});

export const authRouter = Router();

authRouter.post("/register", authLimiter, validate({ body: registerSchema }), controller.register);
authRouter.post("/login", authLimiter, validate({ body: loginSchema }), controller.login);
authRouter.post("/refresh", controller.refresh);
authRouter.post("/logout", controller.logout);
authRouter.post(
  "/change-password",
  requireAuth,
  validate({ body: changePasswordSchema }),
  controller.changePassword,
);
