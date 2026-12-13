import { Router } from "express";
import type { RequestHandler } from "express";
import { updateProfileSchema } from "@fintrack/shared";
import { AppError } from "../../lib/AppError";
import { requireAuth } from "../../middleware/requireAuth";
import { validate } from "../../middleware/validate";
import { User, toPublicUser } from "./user.model";

const getMe: RequestHandler = async (_req, res) => {
  const user = await User.findById(res.locals.userId);
  if (!user) throw AppError.unauthorized("User no longer exists");
  res.json({ user: toPublicUser(user) });
};

const updateMe: RequestHandler = async (req, res) => {
  const user = await User.findByIdAndUpdate(
    res.locals.userId,
    { $set: req.body },
    { new: true, runValidators: true },
  );
  if (!user) throw AppError.unauthorized("User no longer exists");
  res.json({ user: toPublicUser(user) });
};

export const usersRouter = Router();

usersRouter.get("/me", requireAuth, getMe);
usersRouter.patch("/me", requireAuth, validate({ body: updateProfileSchema }), updateMe);
