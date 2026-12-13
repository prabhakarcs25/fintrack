import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import request from "supertest";
import type { Response } from "supertest";
import { createApp } from "../src/app";
import { setupDb, clearDb, teardownDb } from "./helpers/db";

const app = createApp();
const creds = { name: "Asha Verma", email: "asha@example.com", password: "Passw0rd123" };

// Turns Set-Cookie headers into a Cookie header value
const cookieOf = (res: Response) =>
  (res.headers["set-cookie"] as unknown as string[]).map((c) => c.split(";")[0]);

const register = () => request(app).post("/api/v1/auth/register").send(creds);

beforeAll(setupDb);
afterEach(clearDb);
afterAll(teardownDb);

describe("register", () => {
  it("creates a user, returns a token and sets an httpOnly refresh cookie", async () => {
    const res = await register();
    expect(res.status).toBe(201);
    expect(res.body.accessToken).toBeTypeOf("string");
    expect(res.body.user.email).toBe(creds.email);
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.headers["set-cookie"][0]).toContain("HttpOnly");
  });

  it("rejects a duplicate email with 409", async () => {
    await register();
    const res = await register();
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("CONFLICT");
  });

  it("rejects a weak password with VALIDATION_ERROR", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({ ...creds, password: "short" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("login", () => {
  it("logs in with correct credentials", async () => {
    await register();
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: creds.email, password: creds.password });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTypeOf("string");
  });

  it("returns the same 401 for a wrong password and an unknown email", async () => {
    await register();
    const wrong = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: creds.email, password: "Wrong12345" });
    const unknown = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "nobody@example.com", password: "Wrong12345" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error.message).toBe(unknown.body.error.message);
  });
});

describe("protected routes", () => {
  it("GET /me needs a token", async () => {
    const res = await request(app).get("/api/v1/me");
    expect(res.status).toBe(401);
  });

  it("GET /me and PATCH /me work with a token", async () => {
    const { body } = await register();
    const auth = { Authorization: `Bearer ${body.accessToken}` };

    const me = await request(app).get("/api/v1/me").set(auth);
    expect(me.status).toBe(200);
    expect(me.body.user.currency).toBe("INR");

    const updated = await request(app).patch("/api/v1/me").set(auth).send({ currency: "USD" });
    expect(updated.status).toBe(200);
    expect(updated.body.user.currency).toBe("USD");
  });
});

describe("refresh and logout", () => {
  it("rotates the refresh token and detects reuse", async () => {
    const first = cookieOf(await register());

    const rotated = await request(app).post("/api/v1/auth/refresh").set("Cookie", first);
    expect(rotated.status).toBe(200);
    expect(rotated.body.accessToken).toBeTypeOf("string");

    // The old token is now revoked; replaying it must fail and revoke the new one too
    const replay = await request(app).post("/api/v1/auth/refresh").set("Cookie", first);
    expect(replay.status).toBe(401);
    const second = cookieOf(rotated);
    const afterReplay = await request(app).post("/api/v1/auth/refresh").set("Cookie", second);
    expect(afterReplay.status).toBe(401);
  });

  it("logout revokes the refresh token", async () => {
    const cookie = cookieOf(await register());
    const out = await request(app).post("/api/v1/auth/logout").set("Cookie", cookie);
    expect(out.status).toBe(204);
    const res = await request(app).post("/api/v1/auth/refresh").set("Cookie", cookie);
    expect(res.status).toBe(401);
  });
});

describe("change password", () => {
  it("changes the password and signs out other sessions", async () => {
    const reg = await register();
    const cookie = cookieOf(reg);
    const res = await request(app)
      .post("/api/v1/auth/change-password")
      .set({ Authorization: `Bearer ${reg.body.accessToken}` })
      .send({ currentPassword: creds.password, newPassword: "NewPassw0rd456" });
    expect(res.status).toBe(204);

    const oldRefresh = await request(app).post("/api/v1/auth/refresh").set("Cookie", cookie);
    expect(oldRefresh.status).toBe(401);

    const oldLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: creds.email, password: creds.password });
    expect(oldLogin.status).toBe(401);
    const newLogin = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: creds.email, password: "NewPassw0rd456" });
    expect(newLogin.status).toBe(200);
  });
});
