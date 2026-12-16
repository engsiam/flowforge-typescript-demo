-- Credentials login: scrypt password hash on User.
-- Nullable because seeded team members have no login password;
-- only the demo account (seeded with a hash) can sign in.
ALTER TABLE "User" ADD COLUMN "passwordHash" TEXT;
