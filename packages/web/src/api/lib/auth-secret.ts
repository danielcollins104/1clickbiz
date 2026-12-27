const DEV_FALLBACK_SECRET = "default_better_auth_secret_dev_32_chars_min";

/** Resolve Better Auth's secret. Production must fail closed when it is missing. */
export function resolveBetterAuthSecret(env: NodeJS.ProcessEnv = process.env): string {
  const secret = env.BETTER_AUTH_SECRET?.trim();
  if (secret) return secret;

  if (env.NODE_ENV === "production") {
    throw new Error(
      "BETTER_AUTH_SECRET is required in production. Refusing to start with a development fallback secret.",
    );
  }

  console.warn(
    "[auth] BETTER_AUTH_SECRET is not set; using a development fallback secret. Set BETTER_AUTH_SECRET before deploying.",
  );
  return DEV_FALLBACK_SECRET;
}
