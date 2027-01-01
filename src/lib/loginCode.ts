import "server-only";
import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import { db } from "./db";
import { emailLoginCode } from "./email";

/*
 * Email login: we email a 6-digit code and the person types it in. Only a hash of the code is kept.
 * A code works once, for 10 minutes, and 5 wrong guesses use it up. Each email can get 3 codes per
 * 15 minutes, so the login form can't be used to flood someone's inbox.
 */

const CODE_MINUTES = 10;
const MAX_ATTEMPTS = 5;

export const normalizeEmail = (value: unknown) => {
  const email = String(value ?? "").trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254 ? email : null;
};

function hash(email: string, code: string) {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "";
  return createHash("sha256").update(`${email}:${code}:${secret}`).digest("hex");
}

/** Emails a new code. Returns a message for the person if it couldn't be sent. */
export async function sendLoginCode(email: string): Promise<string | null> {
  const sql = await db();
  const [{ recent }] = await sql<{ recent: number }[]>`
    select count(*)::int as recent from login_codes
    where email = ${email} and created_at > now() - interval '15 minutes'`;
  if (recent >= 3) return "We’ve sent a few codes already. Check your inbox and spam folder, or try again in 15 minutes.";

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await sql`
    insert into login_codes (email, code_hash, expires_at)
    values (${email}, ${hash(email, code)}, now() + make_interval(mins => ${CODE_MINUTES}))`;
  const error = await emailLoginCode(email, code);
  if (error) {
    console.error("Login code email failed:", error);
    return "We couldn’t send the email. Please check the address, or use Google instead.";
  }
  return null;
}

/** True if the code is the newest one sent to this email, unused, unexpired and not guessed at too often. */
export async function checkLoginCode(email: string, code: string): Promise<boolean> {
  if (!/^\d{6}$/.test(code)) return false;
  const sql = await db();
  const [row] = await sql<{ id: string; code_hash: string; attempts: number }[]>`
    select id, code_hash, attempts from login_codes
    where email = ${email} and used_at is null and expires_at > now()
    order by created_at desc limit 1`;
  if (!row || row.attempts >= MAX_ATTEMPTS) return false;

  const matches = timingSafeEqual(Buffer.from(row.code_hash), Buffer.from(hash(email, code)));
  if (!matches) {
    await sql`update login_codes set attempts = attempts + 1 where id = ${row.id}`;
    return false;
  }
  // Used once only: the update fails to match if another request used it first.
  const used = await sql`update login_codes set used_at = now() where id = ${row.id} and used_at is null returning id`;
  return used.length === 1;
}
