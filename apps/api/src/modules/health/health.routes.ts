import { Router } from "express";
import mongoose from "mongoose";
import type { HealthResponse, ReadyResponse } from "@fintrack/shared";

export const healthRouter = Router();

// Liveness: is the process running?
healthRouter.get("/health", (_req, res) => {
  const body: HealthResponse = {
    status: "ok",
    service: "fintrack-api",
    time: new Date().toISOString(),
  };
  res.json(body);
});

// Readiness: can the API serve real traffic (database connected)?
healthRouter.get("/ready", (_req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  const body: ReadyResponse = {
    status: dbUp ? "ready" : "not_ready",
    db: dbUp ? "up" : "down",
  };
  res.status(dbUp ? 200 : 503).json(body);
});
