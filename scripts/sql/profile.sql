-- Profile page: quiz scores, daily streaks and learning preferences.
-- Matches config/schema.js. Only adds new tables. Safe to run more than once.

-- 1. One row per finished quiz.
CREATE TABLE IF NOT EXISTS "quizAttempt" (
  "id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  "userEmail" varchar NOT NULL REFERENCES users ("email") ON DELETE CASCADE,
  "courseCid" varchar NOT NULL,
  "chapterIndex" integer NOT NULL,
  "topicIndex" integer NOT NULL,
  "topicName" varchar,
  "score" integer NOT NULL,
  "total" integer NOT NULL,
  "createdAt" timestamp DEFAULT now()
);
CREATE INDEX IF NOT EXISTS quiz_attempt_user_idx ON "quizAttempt" ("userEmail");

-- 2. One row per day on which a learner finished a chapter or a quiz.
CREATE TABLE IF NOT EXISTS "activity" (
  "userEmail" varchar NOT NULL REFERENCES users ("email") ON DELETE CASCADE,
  "day" date NOT NULL,
  "count" integer NOT NULL DEFAULT 1,
  PRIMARY KEY ("userEmail", "day")
);

-- 3. What a learner told us about themselves; used to shape new courses.
CREATE TABLE IF NOT EXISTS "learningPreference" (
  "userEmail" varchar PRIMARY KEY REFERENCES users ("email") ON DELETE CASCADE,
  "goal" varchar,
  "level" varchar,
  "language" varchar,
  "updatedAt" timestamp DEFAULT now()
);
