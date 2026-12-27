import crypto from "node:crypto";
import firebaseConfig from "../../firebase-applet-config.json";

const GOOGLE_CERTS_URL =
  "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com";
const CLOCK_SKEW_SECONDS = 60;

export interface VerifiedFirebaseIdentity {
  uid: string;
  email: string | null;
  emailVerified: boolean;
  name: string | null;
  picture: string | null;
  signInProvider: string | null;
}

interface FirebaseIdTokenPayload {
  iss?: unknown;
  aud?: unknown;
  sub?: unknown;
  exp?: unknown;
  iat?: unknown;
  auth_time?: unknown;
  email?: unknown;
  email_verified?: unknown;
  name?: unknown;
  picture?: unknown;
  firebase?: { sign_in_provider?: unknown };
}

let cachedCerts: { keys: Record<string, string>; expiresAt: number } | null = null;

export function resetFirebaseCertCacheForTests() {
  cachedCerts = null;
}

export function firebaseProjectId(): string {
  return (
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.VITE_FIREBASE_PROJECT_ID?.trim() ||
    firebaseConfig.projectId
  );
}

function decodeJwtPart(part: string): unknown {
  return JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
}

function parseCacheMaxAge(cacheControl: string | null): number {
  const match = cacheControl?.match(/max-age=(\d+)/i);
  const seconds = match ? Number(match[1]) : 3600;
  return Number.isFinite(seconds) && seconds > 0 ? seconds : 3600;
}

async function getGoogleSecureTokenCerts(): Promise<Record<string, string>> {
  if (cachedCerts && cachedCerts.expiresAt > Date.now()) {
    return cachedCerts.keys;
  }

  const response = await fetch(GOOGLE_CERTS_URL);
  if (!response.ok) {
    throw new Error("Unable to fetch Firebase signing certificates");
  }

  const keys = (await response.json()) as Record<string, string>;
  if (!keys || typeof keys !== "object") {
    throw new Error("Invalid Firebase signing certificates");
  }

  cachedCerts = {
    keys,
    expiresAt: Date.now() + parseCacheMaxAge(response.headers.get("cache-control")) * 1000,
  };
  return keys;
}

function assertNumericDate(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Firebase ID token missing ${label}`);
  }
  return value;
}

/**
 * Cryptographically verify a Firebase/Google ID token against this project's
 * Firebase config: RS256 signature, expiry, issuer, and audience.
 */
export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseIdentity> {
  const token = idToken.trim();
  const parts = token.split(".");
  if (parts.length !== 3 || parts.some((part) => !part)) {
    throw new Error("Malformed Firebase ID token");
  }

  const [encodedHeader, encodedPayload, encodedSignature] = parts;
  let header: { alg?: unknown; kid?: unknown; typ?: unknown };
  let payload: FirebaseIdTokenPayload;
  try {
    header = decodeJwtPart(encodedHeader) as { alg?: unknown; kid?: unknown; typ?: unknown };
    payload = decodeJwtPart(encodedPayload) as FirebaseIdTokenPayload;
  } catch {
    throw new Error("Malformed Firebase ID token");
  }

  if (header.alg !== "RS256" || typeof header.kid !== "string" || !header.kid) {
    throw new Error("Invalid Firebase ID token header");
  }

  const projectId = firebaseProjectId();
  const now = Math.floor(Date.now() / 1000);
  const exp = assertNumericDate(payload.exp, "exp");
  const iat = assertNumericDate(payload.iat, "iat");
  const authTime =
    payload.auth_time === undefined ? iat : assertNumericDate(payload.auth_time, "auth_time");

  if (exp + CLOCK_SKEW_SECONDS < now) {
    throw new Error("Firebase ID token expired");
  }
  if (iat - CLOCK_SKEW_SECONDS > now || authTime - CLOCK_SKEW_SECONDS > now) {
    throw new Error("Firebase ID token issued in the future");
  }
  if (payload.aud !== projectId) {
    throw new Error("Firebase ID token audience mismatch");
  }
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error("Firebase ID token issuer mismatch");
  }
  if (typeof payload.sub !== "string" || !payload.sub) {
    throw new Error("Firebase ID token missing subject");
  }

  const certs = await getGoogleSecureTokenCerts();
  const cert = certs[header.kid];
  if (!cert) {
    throw new Error("Firebase ID token signed with unknown key");
  }

  const verifier = crypto.createVerify("RSA-SHA256");
  verifier.update(`${encodedHeader}.${encodedPayload}`);
  const signatureValid = verifier.verify(crypto.createPublicKey(cert), Buffer.from(encodedSignature, "base64url"));
  if (!signatureValid) {
    throw new Error("Firebase ID token signature invalid");
  }

  const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
  const signInProvider =
    typeof payload.firebase?.sign_in_provider === "string" ? payload.firebase.sign_in_provider : null;

  return {
    uid: payload.sub,
    email: email || null,
    emailVerified: payload.email_verified === true,
    name: typeof payload.name === "string" ? payload.name : null,
    picture: typeof payload.picture === "string" ? payload.picture : null,
    signInProvider,
  };
}

/** Derive the backend account email strictly from a verified Firebase identity. */
export function emailFromVerifiedIdentity(identity: VerifiedFirebaseIdentity): string | null {
  if (identity.email) return identity.email;
  if (identity.signInProvider === "anonymous") {
    return `guest_${identity.uid}@anonymous.invalid`;
  }
  return null;
}
