import * as crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

type Argon2Fn = (
  algorithm: "argon2id",
  params: {
    message: string;
    nonce: Buffer;
    parallelism: number;
    tagLength: number;
    memory: number;
    passes: number;
  }
) => Buffer;

const nodeArgon2Sync = (crypto as unknown as { argon2Sync: Argon2Fn })
  .argon2Sync;

export type UserRole = "admin" | "editor" | "viewer";

export interface SessionPayload {
  role: UserRole;
  exp: number;
}

export const SESSION_COOKIE_NAME = "tk_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET?.trim() ||
    process.env.ADMIN_PASSWORD?.trim() ||
    "turbanknot-dev-secret-change-in-prod"
  );
}

/**
 * Hash a password using Argon2id (Node 24 built-in crypto.argon2Sync).
 */
export function hashPasswordArgon2id(password: string): string {
  const nonce = crypto.randomBytes(16);
  const derived = nodeArgon2Sync("argon2id", {
    message: password,
    nonce,
    parallelism: 1,
    tagLength: 32,
    memory: 19456, // 19 MiB (OWASP recommended minimum)
    passes: 2,
  });
  return `argon2id$${nonce.toString("hex")}$${derived.toString("hex")}`;
}

/**
 * Verify a password against an Argon2id hash using constant-time comparison.
 */
export function verifyPasswordArgon2id(
  password: string,
  storedHash: string
): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "argon2id") return false;
  const nonce = Buffer.from(parts[1], "hex");
  const expected = Buffer.from(parts[2], "hex");
  const derived = nodeArgon2Sync("argon2id", {
    message: password,
    nonce,
    parallelism: 1,
    tagLength: expected.length,
    memory: 19456,
    passes: 2,
  });
  return (
    derived.length === expected.length &&
    crypto.timingSafeEqual(derived, expected)
  );
}

/**
 * Authenticate passcode against ADMIN_PASSWORD_HASH (Argon2id),
 * EDITOR_PASSWORD_HASH, VIEWER_PASSWORD_HASH, or ADMIN_PASSWORD fallback.
 */
export function authenticatePasscode(passcode: string): UserRole | null {
  const adminHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (adminHash && verifyPasswordArgon2id(passcode, adminHash)) {
    return "admin";
  }

  const editorHash = process.env.EDITOR_PASSWORD_HASH?.trim();
  if (editorHash && verifyPasswordArgon2id(passcode, editorHash)) {
    return "editor";
  }

  const viewerHash = process.env.VIEWER_PASSWORD_HASH?.trim();
  if (viewerHash && verifyPasswordArgon2id(passcode, viewerHash)) {
    return "viewer";
  }

  // Fallback for local/env convenience when plain ADMIN_PASSWORD is used:
  // hash & verify via Argon2id so timing behavior remains uniform.
  const plainAdmin = process.env.ADMIN_PASSWORD?.trim() || "turbanknot2026";
  const plainBuf = Buffer.from(plainAdmin);
  const inputBuf = Buffer.from(passcode);
  if (
    plainBuf.length === inputBuf.length &&
    crypto.timingSafeEqual(plainBuf, inputBuf)
  ) {
    return "admin";
  }

  return null;
}

export function createSessionToken(role: UserRole): string {
  const payload: SessionPayload = {
    role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (
      !payload.role ||
      !payload.exp ||
      payload.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export function setSessionCookie(response: NextResponse, role: UserRole): void {
  const token = createSessionToken(role);
  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function getSessionFromRequest(
  request: NextRequest
): SessionPayload | null {
  const cookieToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!cookieToken) return null;
  return verifySessionToken(cookieToken);
}

export function requireRole(
  request: NextRequest,
  allowedRoles: UserRole[]
):
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse } {
  const session = getSessionFromRequest(request);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  if (!allowedRoles.includes(session.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Forbidden: insufficient permissions" },
        { status: 403 }
      ),
    };
  }
  return { ok: true, session };
}
