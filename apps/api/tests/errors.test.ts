import { describe, it, expect } from "vitest";
import express from "express";
import request from "supertest";
import { z } from "zod";
import { createApp } from "../src/app";
import { validate } from "../src/middleware/validate";
import { errorHandler } from "../src/middleware/errorHandler";

describe("error handling", () => {
  it("returns a JSON 404 for unknown routes", async () => {
    const res = await request(createApp()).get("/api/v1/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("returns 400 for malformed JSON", async () => {
    const res = await request(createApp())
      .post("/api/v1/health")
      .set("Content-Type", "application/json")
      .send("{bad json");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("BAD_REQUEST");
  });
});

describe("validate middleware", () => {
  const app = express();
  app.use(express.json());
  app.post("/t", validate({ body: z.object({ name: z.string().min(2) }) }), (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);

  it("rejects invalid bodies with VALIDATION_ERROR", async () => {
    const res = await request(app).post("/t").send({ name: "a" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.details[0].path).toBe("name");
  });

  it("accepts valid bodies", async () => {
    const res = await request(app).post("/t").send({ name: "Asha" });
    expect(res.status).toBe(200);
  });
});
