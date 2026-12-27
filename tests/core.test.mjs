import test from "node:test";
import assert from "node:assert/strict";
import { argon2Sync, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

test("Argon2id hashing and constant-time verification", () => {
  const password = "turbanknot-secure-pass";
  const nonce = randomBytes(16);
  const derived = argon2Sync("argon2id", {
    message: password,
    nonce,
    parallelism: 1,
    tagLength: 32,
    memory: 19456,
    passes: 2,
  });
  const stored = `argon2id$${nonce.toString("hex")}$${derived.toString("hex")}`;

  const [, nHex, hHex] = stored.split("$");
  const check = argon2Sync("argon2id", {
    message: password,
    nonce: Buffer.from(nHex, "hex"),
    parallelism: 1,
    tagLength: 32,
    memory: 19456,
    passes: 2,
  });
  assert.equal(timingSafeEqual(check, Buffer.from(hHex, "hex")), true);

  const wrong = argon2Sync("argon2id", {
    message: "wrong-password",
    nonce: Buffer.from(nHex, "hex"),
    parallelism: 1,
    tagLength: 32,
    memory: 19456,
    passes: 2,
  });
  assert.equal(timingSafeEqual(wrong, Buffer.from(hHex, "hex")), false);
});

test("Stateless HMAC session token rejects tampering", () => {
  const secret = "test-secret";
  const payload = Buffer.from(
    JSON.stringify({ role: "admin", exp: Math.floor(Date.now() / 1000) + 3600 })
  ).toString("base64url");
  const sig = createHmac("sha256", secret).update(payload).digest("base64url");
  const token = `${payload}.${sig}`;

  const [enc, s] = token.split(".");
  const expected = createHmac("sha256", secret).update(enc).digest("base64url");
  assert.equal(s, expected);

  const tamperedPayload = Buffer.from(
    JSON.stringify({ role: "viewer", exp: Math.floor(Date.now() / 1000) + 3600 })
  ).toString("base64url");
  const tamperedExpected = createHmac("sha256", secret)
    .update(tamperedPayload)
    .digest("base64url");
  assert.notEqual(s, tamperedExpected);
});

test("Strict pheta quantity clamping (0<=Orange<=50, 0<=Pink<=60)", () => {
  const clampOrange = (v) => Math.max(0, Math.min(50, Math.round(v)));
  const clampPink = (v) => Math.max(0, Math.min(60, Math.round(v)));

  assert.equal(clampOrange(-5), 0);
  assert.equal(clampOrange(25), 25);
  assert.equal(clampOrange(99), 50);

  assert.equal(clampPink(-1), 0);
  assert.equal(clampPink(45), 45);
  assert.equal(clampPink(120), 60);
});

test("Circuit breaker opens after threshold failures", () => {
  let failures = 0;
  let state = "CLOSED";
  const threshold = 3;

  const recordFailure = () => {
    failures += 1;
    if (failures >= threshold) state = "OPEN";
  };

  recordFailure();
  assert.equal(state, "CLOSED");
  recordFailure();
  assert.equal(state, "CLOSED");
  recordFailure();
  assert.equal(state, "OPEN");
});
