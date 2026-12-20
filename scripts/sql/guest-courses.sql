-- Guest course creation (no login needed to try PromptEdu).
-- Matches config/schema.js. Safe to run more than once.
-- Run this in the Neon SQL editor BEFORE deploying the code that uses it.

-- 1. Guest courses have no account yet, so the owner email becomes optional.
ALTER TABLE courses ALTER COLUMN "userEmail" DROP NOT NULL;

-- 2. The anonymous creator's id (from the pe_guest cookie). Cleared on sign-in.
ALTER TABLE courses ADD COLUMN IF NOT EXISTS "guestId" varchar;

-- 3. Guest courses are looked up by this column on every dashboard load.
CREATE INDEX IF NOT EXISTS courses_guest_id_idx ON courses ("guestId");
