import type { CookieOptions, RequestHandler, Response } from "express";
import { API_PREFIX, type AuthResponse } from "@fintrack/shared";
import { env } from "../../config/env";
import * as authService from "./auth.service";

const COOKIE_NAME = "refresh_token";

function baseCookie(): CookieOptions {
  const prod = env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: prod,
    sameSite: prod ? "none" : "lax",
    path: `${API_PREFIX}/auth`,
  };
}

function sendSession(res: Response, status: number, session: authService.Session) {
  res.cookie(COOKIE_NAME, session.refreshToken, {
    ...baseCookie(),
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 86_400_000,
  });
  const body: AuthResponse = { accessToken: session.accessToken, user: session.user };
  res.status(status).json(body);
}

export const register: RequestHandler = async (req, res) => {
  sendSession(res, 201, await authService.register(req.body, req.get("user-agent")));
};

export const login: RequestHandler = async (req, res) => {
  sendSession(res, 200, await authService.login(req.body, req.get("user-agent")));
};

export const refresh: RequestHandler = async (req, res) => {
  const token = req.cookies?.[COOKIE_NAME];
  sendSession(res, 200, await authService.refresh(token, req.get("user-agent")));
};

export const logout: RequestHandler = async (req, res) => {
  await authService.logout(req.cookies?.[COOKIE_NAME]);
  res.clearCookie(COOKIE_NAME, baseCookie());
  res.status(204).end();
};

export const changePassword: RequestHandler = async (req, res) => {
  await authService.changePassword(res.locals.userId, req.body);
  res.clearCookie(COOKIE_NAME, baseCookie());
  res.status(204).end();
};
