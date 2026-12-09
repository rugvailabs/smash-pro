import { createSession, verifyCredentials } from "@/server/auth";
import { handle, json } from "@/server/http";

/* Login brute-force throttle: 5 failed attempts per email+IP per 10
   minutes. In-memory (single instance) — resets on deploy, which is fine
   for this threat model (credential stuffing / guessing), not a durable
   audit trail (that's audit_log). */
const WINDOW_MS = 10 * 60_000;
const MAX_ATTEMPTS = 5;
const attempts = new Map<string, { count: number; windowStart: number }>();

function tooManyAttempts(key: string): boolean {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now - entry.windowStart > WINDOW_MS) return false;
  return entry.count >= MAX_ATTEMPTS;
}

function recordFailure(key: string) {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || now - entry.windowStart > WINDOW_MS) {
    attempts.set(key, { count: 1, windowStart: now });
  } else {
    entry.count += 1;
  }
}

function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export async function POST(req: Request) {
  return handle(async () => {
    const { email, password } = (await req.json()) as { email?: string; password?: string };
    if (!email || !password) return json({ error: "Email and password are required" }, 400);
    const key = `${email.toLowerCase().trim()}:${clientIp(req)}`;
    if (tooManyAttempts(key)) {
      return json({ error: "Too many attempts — try again in a few minutes" }, 429);
    }
    const user = await verifyCredentials(email, password);
    if (!user) {
      recordFailure(key);
      return json({ error: "Email or password is incorrect" }, 401);
    }
    attempts.delete(key);
    await createSession(user.id);
    return json({ ok: true });
  });
}
