import bcrypt from "bcryptjs";
import type { Types } from "mongoose";
import type { ChangePasswordInput, LoginInput, PublicUser, RegisterInput } from "@fintrack/shared";
import { env } from "../../config/env";
import { AppError } from "../../lib/AppError";
import { generateRefreshToken, hashRefreshToken, signAccessToken } from "../../lib/tokens";
import { User, toPublicUser } from "../users/user.model";
import { RefreshToken } from "./refreshToken.model";

export interface Session {
  accessToken: string;
  refreshToken: string;
  user: PublicUser;
}

// Compared against when the email is unknown, so response time does not reveal which emails exist
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", env.BCRYPT_COST);

async function createSession(
  userId: Types.ObjectId,
  user: PublicUser,
  userAgent?: string,
): Promise<Session> {
  const refreshToken = generateRefreshToken();
  await RefreshToken.create({
    userId,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86_400_000),
    userAgent,
  });
  return { accessToken: await signAccessToken(String(userId)), refreshToken, user };
}

export async function register(input: RegisterInput, userAgent?: string) {
  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_COST);
  try {
    const user = await User.create({ name: input.name, email: input.email, passwordHash });
    return await createSession(user._id, toPublicUser(user), userAgent);
  } catch (err) {
    if ((err as { code?: number }).code === 11000) {
      throw AppError.conflict("Email is already registered");
    }
    throw err;
  }
}

export async function login(input: LoginInput, userAgent?: string) {
  const user = await User.findOne({ email: input.email }).select("+passwordHash");
  const ok = await bcrypt.compare(input.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw AppError.unauthorized("Invalid email or password");
  return createSession(user._id, toPublicUser(user), userAgent);
}

// Rotation: every refresh token works once. Replaying a used one revokes all sessions.
export async function refresh(token: string | undefined, userAgent?: string) {
  if (!token) throw AppError.unauthorized("Missing refresh token");

  const record = await RefreshToken.findOne({ tokenHash: hashRefreshToken(token) });
  if (!record) throw AppError.unauthorized("Invalid refresh token");

  if (record.revokedAt) {
    await RefreshToken.updateMany(
      { userId: record.userId, revokedAt: null },
      { revokedAt: new Date() },
    );
    throw AppError.unauthorized("Refresh token reuse detected, please log in again");
  }
  if (record.expiresAt <= new Date()) throw AppError.unauthorized("Refresh token expired");

  const user = await User.findById(record.userId);
  if (!user) throw AppError.unauthorized("User no longer exists");

  record.revokedAt = new Date();
  await record.save();
  return createSession(user._id, toPublicUser(user), userAgent);
}

export async function logout(token: string | undefined) {
  if (!token) return;
  await RefreshToken.updateOne(
    { tokenHash: hashRefreshToken(token), revokedAt: null },
    { revokedAt: new Date() },
  );
}

export async function changePassword(userId: string, input: ChangePasswordInput) {
  const user = await User.findById(userId).select("+passwordHash");
  if (!user) throw AppError.unauthorized("User no longer exists");

  const ok = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!ok) throw AppError.badRequest("Current password is incorrect");

  user.passwordHash = await bcrypt.hash(input.newPassword, env.BCRYPT_COST);
  await user.save();
  // Changing the password signs the user out everywhere
  await RefreshToken.updateMany({ userId: user._id, revokedAt: null }, { revokedAt: new Date() });
}
