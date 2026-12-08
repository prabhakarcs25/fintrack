import express from "express";
import cors from "cors";
import helmet from "helmet";
import { API_PREFIX, type HealthResponse } from "@fintrack/shared";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: (process.env.CORS_ORIGIN ?? "http://localhost:5173").split(","),
    }),
  );
  app.use(express.json());

  app.get(`${API_PREFIX}/health`, (_req, res) => {
    const body: HealthResponse = {
      status: "ok",
      service: "fintrack-api",
      time: new Date().toISOString(),
    };
    res.json(body);
  });

  return app;
}
