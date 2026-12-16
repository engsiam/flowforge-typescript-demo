/**
 * Demo credentials, shown pre-filled on the login page so an employer
 * reviewing this job demo can sign in with one click. Kept in their
 * own module (separate from src/lib/auth.ts) so importing them into
 * the client bundle never pulls in session-signing code. The matching
 * user, with a scrypt password hash, is seeded in src/lib/seed-data.ts
 * and prisma/seed.sql.
 */
export const DEMO_EMAIL = "demo@flowforge.app";
export const DEMO_PASSWORD = "demo1234";
