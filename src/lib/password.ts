import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

/**
 * Password hashing with Node's built-in scrypt (no native dependency
 * to compile on Vercel/Netlify). Stored format:
 *
 *   scrypt$<salt-hex>$<derived-key-hex>
 *
 * A fresh random salt per password means two users with the same
 * password still get different hashes, and precomputed rainbow
 * tables are useless. Verification compares in constant time.
 */

const scryptAsync = promisify(scrypt);
const KEY_LENGTH = 64;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

/**
 * Check a plain password against a stored hash. Returns false (never
 * throws) for null/malformed hashes, e.g. seeded team members who
 * have no login password.
 */
export async function verifyPassword(
  password: string,
  storedHash: string | null | undefined,
): Promise<boolean> {
  if (!storedHash) return false;
  const [scheme, salt, expectedHex] = storedHash.split("$");
  if (scheme !== "scrypt" || !salt || !expectedHex) return false;

  const derived = (await scryptAsync(password, salt, KEY_LENGTH)) as Buffer;
  const expected = Buffer.from(expectedHex, "hex");
  // timingSafeEqual throws on length mismatch, so guard first; the
  // length itself is not secret.
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}
