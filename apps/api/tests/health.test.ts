import { describe, it, expect } from "vitest";
import request from "supertest";
import { createApp } from "../src/app";

describe("health endpoints", () => {
  it("GET /api/v1/health returns ok", async () => {
    const res = await request(createApp()).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("GET /api/v1/ready returns 503 when the database is not connected", async () => {
    const res = await request(createApp()).get("/api/v1/ready");
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: "not_ready", db: "down" });
  });
});
