import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { POST as login } from "@/app/api/auth/login/route";
import { createSessionToken, SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo-account";
import { hashPassword, verifyPassword } from "@/lib/password";
import { seedAuthUsers } from "@/lib/seed-data";
import { middleware } from "@/middleware";
import type { User } from "@/lib/types";

const demoUser: User = {
  id: "user-demo",
  name: "Demo User",
  email: DEMO_EMAIL,
  role: "admin",
  avatarColor: "#b4f224",
};

function loginRequest(email: string, password: string): Request {
  return new Request("http://localhost/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
}

describe("password hashing (scrypt)", () => {
  it("hashes and verifies, rejecting wrong passwords", async () => {
    const hash = await hashPassword("correct horse battery staple");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(hash).not.toContain("correct horse");
    expect(await verifyPassword("correct horse battery staple", hash)).toBe(true);
    expect(await verifyPassword("wrong password", hash)).toBe(false);
  });

  it("uses a fresh salt per hash", async () => {
    const [first, second] = await Promise.all([
      hashPassword(DEMO_PASSWORD),
      hashPassword(DEMO_PASSWORD),
    ]);
    expect(first).not.toBe(second);
  });

  it("seeded demo hash matches the documented demo password", async () => {
    const demo = seedAuthUsers().find((user) => user.email === DEMO_EMAIL);
    expect(demo).toBeDefined();
    expect(await verifyPassword(DEMO_PASSWORD, demo?.passwordHash)).toBe(true);
    // Team members have no password and can never sign in.
    const member = seedAuthUsers().find((user) => user.email === "ayesha@example.com");
    expect(await verifyPassword(DEMO_PASSWORD, member?.passwordHash)).toBe(false);
  });
});

describe("session tokens (JWT)", () => {
  it("round-trips the public user profile", async () => {
    const token = await createSessionToken(demoUser);
    expect(await verifySessionToken(token)).toEqual(demoUser);
  });

  it("rejects missing and tampered tokens", async () => {
    expect(await verifySessionToken(undefined)).toBeNull();
    expect(await verifySessionToken("not-a-token")).toBeNull();
    const token = await createSessionToken(demoUser);
    const [header, payload] = token.split(".");
    expect(await verifySessionToken(`${header}.${payload}.invalidsignature`)).toBeNull();
  });
});

describe("POST /api/auth/login", () => {
  it("signs in the demo account and sets an httpOnly session cookie", async () => {
    const response = await login(loginRequest(DEMO_EMAIL, DEMO_PASSWORD));
    expect(response.status).toBe(200);

    const body = (await response.json()) as { data: User };
    expect(body.data.email).toBe(DEMO_EMAIL);
    // The password hash must never leave the server.
    expect(body.data).not.toHaveProperty("passwordHash");

    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain(`${SESSION_COOKIE}=`);
    expect(cookie.toLowerCase()).toContain("httponly");
  });

  it("rejects a wrong password with 401", async () => {
    const response = await login(loginRequest(DEMO_EMAIL, "wrong-password"));
    expect(response.status).toBe(401);
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("rejects an unknown email with the same 401", async () => {
    const response = await login(loginRequest("nobody@example.com", DEMO_PASSWORD));
    expect(response.status).toBe(401);
    const body = (await response.json()) as { error: { message: string } };
    expect(body.error.message).toBe("Invalid email or password");
  });
});

describe("middleware route protection", () => {
  it("returns 401 JSON for unauthenticated API calls", async () => {
    const response = await middleware(new NextRequest("http://localhost/api/stats"));
    expect(response.status).toBe(401);
    const body = (await response.json()) as { error: { code: string } };
    expect(body.error.code).toBe("UNAUTHORIZED");
  });

  it("redirects unauthenticated page visits to /login with next", async () => {
    const response = await middleware(new NextRequest("http://localhost/tasks"));
    expect(response.status).toBe(307);
    const location = response.headers.get("location") ?? "";
    expect(location).toContain("/login");
    expect(location).toContain("next=%2Ftasks");
  });

  it("lets signed-in requests through", async () => {
    const token = await createSessionToken(demoUser);
    const request = new NextRequest("http://localhost/api/stats", {
      headers: { cookie: `${SESSION_COOKIE}=${token}` },
    });
    const response = await middleware(request);
    expect(response.status).toBe(200);
  });
});
