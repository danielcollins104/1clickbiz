import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import crypto from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@libsql/client";
import { resolveBetterAuthSecret } from "./lib/auth-secret";
import {
  emailFromVerifiedIdentity,
  resetFirebaseCertCacheForTests,
  verifyFirebaseIdToken,
} from "./lib/firebase-token";

const PROJECT_ID = "gen-lang-client-0205132430";
const CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";

const tmpDir = mkdtempSync(join(tmpdir(), "1clickbiz-security-"));
const dbPath = join(tmpDir, "security.db");

process.env.DATABASE_URL = `file:${dbPath}`;
process.env.NODE_ENV = "test";
process.env.BETTER_AUTH_SECRET = "test_better_auth_secret_32_chars_min";
process.env.FIREBASE_PROJECT_ID = PROJECT_ID;

type TestKeys = {
  kid: string;
  publicPem: string;
  privateKey: crypto.KeyObject;
};

function generateTestKeys(): TestKeys {
  const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  return {
    kid: "test-firebase-kid",
    publicPem: publicKey.export({ type: "spki", format: "pem" }).toString(),
    privateKey,
  };
}

function base64urlJson(value: unknown): string {
  return Buffer.from(JSON.stringify(value)).toString("base64url");
}

function signFirebaseToken(
  keys: TestKeys,
  payload: Record<string, unknown>,
  header: Record<string, unknown> = {},
): string {
  const encodedHeader = base64urlJson({ alg: "RS256", kid: keys.kid, typ: "JWT", ...header });
  const encodedPayload = base64urlJson(payload);
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(`${encodedHeader}.${encodedPayload}`);
  const signature = signer.sign(keys.privateKey).toString("base64url");
  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

function validPayload(overrides: Record<string, unknown> = {}) {
  const now = Math.floor(Date.now() / 1000);
  return {
    iss: `https://securetoken.google.com/${PROJECT_ID}`,
    aud: PROJECT_ID,
    sub: "firebase-user-123",
    email: "founder@example.com",
    email_verified: true,
    name: "Founder",
    iat: now - 10,
    exp: now + 3600,
    auth_time: now - 10,
    firebase: { sign_in_provider: "google.com" },
    ...overrides,
  };
}

async function createAuthTables() {
  const client = createClient({ url: `file:${dbPath}` });
  await client.execute(`
    CREATE TABLE IF NOT EXISTS user (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      email_verified INTEGER NOT NULL DEFAULT 0,
      image TEXT,
      onboarding TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `);
  await client.execute(`
    CREATE TABLE IF NOT EXISTS session (
      id TEXT PRIMARY KEY,
      expires_at INTEGER NOT NULL,
      token TEXT NOT NULL UNIQUE,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      user_id TEXT NOT NULL
    )
  `);
  client.close();
}

describe("BETTER_AUTH_SECRET fallback", () => {
  test("fails closed in production when the secret is missing", () => {
    expect(() => resolveBetterAuthSecret({ NODE_ENV: "production" })).toThrow(/BETTER_AUTH_SECRET/);
  });

  test("keeps a development fallback outside production", () => {
    const secret = resolveBetterAuthSecret({ NODE_ENV: "development" });
    expect(secret.length).toBeGreaterThanOrEqual(32);
  });
});

describe("Firebase ID token verification", () => {
  const keys = generateTestKeys();
  const originalFetch = globalThis.fetch;

  beforeAll(() => {
    resetFirebaseCertCacheForTests();
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === CERTS_URL) {
        return new Response(JSON.stringify({ [keys.kid]: keys.publicPem }), {
          status: 200,
          headers: { "cache-control": "max-age=3600", "content-type": "application/json" },
        });
      }
      return originalFetch(input, init);
    }) as typeof fetch;
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
    resetFirebaseCertCacheForTests();
  });

  test("accepts a token with a valid signature, issuer, audience, and expiry", async () => {
    const identity = await verifyFirebaseIdToken(signFirebaseToken(keys, validPayload()));
    expect(identity.email).toBe("founder@example.com");
    expect(identity.uid).toBe("firebase-user-123");
  });

  test("rejects a forged signature", async () => {
    const other = generateTestKeys();
    const forged = signFirebaseToken({ ...other, kid: keys.kid }, validPayload());
    await expect(verifyFirebaseIdToken(forged)).rejects.toThrow();
  });

  test("rejects the wrong audience", async () => {
    const token = signFirebaseToken(keys, validPayload({ aud: "some-other-project" }));
    await expect(verifyFirebaseIdToken(token)).rejects.toThrow(/audience/);
  });

  test("rejects an expired token", async () => {
    const now = Math.floor(Date.now() / 1000);
    const token = signFirebaseToken(keys, validPayload({ iat: now - 7200, exp: now - 3600, auth_time: now - 7200 }));
    await expect(verifyFirebaseIdToken(token)).rejects.toThrow(/expired/);
  });

  test("derives anonymous emails from the verified uid only", () => {
    expect(
      emailFromVerifiedIdentity({
        uid: "anon-uid",
        email: null,
        emailVerified: false,
        name: null,
        picture: null,
        signInProvider: "anonymous",
      }),
    ).toBe("guest_anon-uid@anonymous.invalid");
  });
});

describe("API authentication", () => {
  const keys = generateTestKeys();
  const originalFetch = globalThis.fetch;
  let app: { fetch: (request: Request) => Response | Promise<Response> };

  beforeAll(async () => {
    await createAuthTables();
    resetFirebaseCertCacheForTests();
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === CERTS_URL) {
        return new Response(JSON.stringify({ [keys.kid]: keys.publicPem }), {
          status: 200,
          headers: { "cache-control": "max-age=3600", "content-type": "application/json" },
        });
      }
      return originalFetch(input, init);
    }) as typeof fetch;
    app = (await import("./index")).default;
  });

  afterAll(() => {
    globalThis.fetch = originalFetch;
    resetFirebaseCertCacheForTests();
    rmSync(tmpDir, { recursive: true, force: true });
  });

  async function post(path: string, body?: unknown, headers?: Record<string, string>) {
    return app.fetch(
      new Request(`http://localhost${path}`, {
        method: "POST",
        headers: { "content-type": "application/json", ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    );
  }

  test("POST /api/auth/google-sync rejects a missing token", async () => {
    const res = await post("/api/auth/google-sync", { email: "danielcollins104@gmail.com" });
    expect(res.status).toBe(401);
    const data = await res.json();
    expect(data.token).toBeUndefined();
  });

  test("POST /api/auth/google-sync rejects a malformed token", async () => {
    const res = await post("/api/auth/google-sync", {
      email: "danielcollins104@gmail.com",
      idToken: "not-a-jwt",
    });
    expect(res.status).toBe(401);
  });

  test("POST /api/auth/google-sync rejects a forged token and cannot mint a session for an arbitrary email", async () => {
    const other = generateTestKeys();
    const forged = signFirebaseToken(
      { ...other, kid: keys.kid },
      validPayload({ email: "danielcollins104@gmail.com", sub: "attacker" }),
    );
    const res = await post("/api/auth/google-sync", {
      email: "danielcollins104@gmail.com",
      idToken: forged,
    });
    expect(res.status).toBe(401);
    const data = await res.json();
    expect(data.token).toBeUndefined();

    const client = createClient({ url: `file:${dbPath}` });
    const users = await client.execute({
      sql: "SELECT email FROM user WHERE email = ?",
      args: ["danielcollins104@gmail.com"],
    });
    const sessions = await client.execute("SELECT id FROM session");
    client.close();
    expect(users.rows.length).toBe(0);
    expect(sessions.rows.length).toBe(0);
  });

  test("POST /api/auth/google-sync mints a session only for the verified token email", async () => {
    const token = signFirebaseToken(keys, validPayload({ email: "verified@example.com" }));
    const res = await post("/api/auth/google-sync", {
      email: "danielcollins104@gmail.com",
      idToken: token,
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.token).toBeTruthy();
    expect(data.user.email).toBe("verified@example.com");
  });

  test.each([
    "/api/gemini/chat",
    "/api/gemini/search-grounding",
    "/api/gemini/maps-grounding",
  ])("unauthenticated POST %s returns 401", async (path) => {
    const res = await post(path, { prompt: "hello", messages: [] });
    expect(res.status).toBe(401);
  });
});
