import worker from "./worker.mjs";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function call(path, init = {}, env = {}) {
  const request = new Request("https://1clickbiz.app" + path, init);
  return worker.fetch(request, env);
}

const health = await call("/api/health");
assert(health.status === 200, "health should be 200");
const healthBody = await health.json();
assert(healthBody.ok === true, "health payload");

const spa = await call("/pricing");
assert(spa.status === 404 || spa.status === 200, "non-api path handled");

const checkoutNoSecret = await call("/api/checkout", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ slugs: ["launch-pass"], customerId: "user_1" }),
});
assert(checkoutNoSecret.status === 503, "checkout without AUTUMN_SECRET_KEY must fail closed");

const accessNoSecret = await call("/api/access", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ customerId: "user_1" }),
});
assert(accessNoSecret.status === 503, "access without secret must fail closed");
const accessBody = await accessNoSecret.json();
assert(Array.isArray(accessBody.tools) && accessBody.tools.length === 0, "failed access must not unlock paid tools");

const unknown = await call(
  "/api/checkout",
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ slugs: ["not-a-plan"], customerId: "user_1" }),
  },
  { AUTUMN_SECRET_KEY: "sk_test_dummy" },
);
assert(unknown.status === 400, "unknown checkout slug must be rejected");

console.log("worker checks passed");
