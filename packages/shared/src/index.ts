export const API_PREFIX = "/api/v1";

export interface HealthResponse {
  status: "ok";
  service: string;
  time: string;
}

export interface ReadyResponse {
  status: "ready" | "not_ready";
  db: "up" | "down";
}

export interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export * from "./auth";
