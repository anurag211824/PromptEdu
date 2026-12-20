import { and, asc, count, desc, eq, notExists, sql } from "drizzle-orm";
import { db } from "@/config/db";
import {
  activityTable,
  coursesTable,
  enrollCourseTable,
  learningPreferenceTable,
  quizAttemptTable,
  quizTable,
  savedVideoTable,
  usersTable,
} from "@/config/schema";
import { cleanPreferences } from "@/lib/preferences";
import { computeStreak } from "@/lib/streak";

const STRONG_PERCENT = 80;
const REVIEW_PERCENT = 70;
const TOPICS_SHOWN = 3;

// Chapters are counted in SQL so that whole courses aren't loaded just for a number.
const chapterCount = sql`case json_typeof(${coursesTable.courseContent})
  when 'array' then json_array_length(${coursesTable.courseContent})
  else 0
end`.mapWith(Number);

/** Notes that the learner finished a chapter or quiz. Never fails the caller. */
export async function recordActivity(email, day) {
  try {
    await db
      .insert(activityTable)
      .values({ userEmail: email, day })
      .onConflictDoUpdate({
        target: [activityTable.userEmail, activityTable.day],
        set: { count: sql`${activityTable.count} + 1` },
      });
  } catch (error) {
    console.error("Could not record activity:", error);
  }
}

export async function getPreferences(email) {
  const [saved] = await db
    .select()
    .from(learningPreferenceTable)
    .where(eq(learningPreferenceTable.userEmail, email));
  return cleanPreferences(saved);
}

export async function savePreferences(email, input) {
  const values = cleanPreferences(input);
  await db
    .insert(learningPreferenceTable)
    .values({ userEmail: email, ...values })
    .onConflictDoUpdate({
      target: learningPreferenceTable.userEmail,
      set: { ...values, updatedAt: new Date() },
    });
  return values;
}

/** Average score, plus the strongest and weakest topics by their latest attempt. */
export function summariseQuizzes(attempts) {
  if (attempts.length === 0) return { attempts: 0, averagePercent: null, strong: [], review: [] };

  const percentOf = (attempt) => Math.round((attempt.score / attempt.total) * 100);
  const latest = new Map();
  for (const attempt of attempts) {
    // Newest first, so the first one seen for a topic is the latest.
    const key = `${attempt.courseCid}:${attempt.chapterIndex}:${attempt.topicIndex}`;
    if (!latest.has(key)) latest.set(key, { ...attempt, percent: percentOf(attempt) });
  }
  const topics = [...latest.values()].sort((a, b) => b.percent - a.percent);

  return {
    attempts: attempts.length,
    averagePercent: Math.round(
      attempts.reduce((sum, attempt) => sum + percentOf(attempt), 0) / attempts.length
    ),
    strong: topics.filter((t) => t.percent >= STRONG_PERCENT).slice(0, TOPICS_SHOWN),
    review: topics
      .filter((t) => t.percent < REVIEW_PERCENT)
      .reverse()
      .slice(0, TOPICS_SHOWN),
  };
}

/** Everything the profile page shows. `today` is the learner's local day. */
export async function getProfile(email, today) {
  const [preferences, [created], [saved], enrollments, attempts, activity] = await Promise.all([
    getPreferences(email),
    db.select({ value: count() }).from(coursesTable).where(eq(coursesTable.userEmail, email)),
    db.select({ value: count() }).from(savedVideoTable).where(eq(savedVideoTable.userEmail, email)),
    db
      .select({
        cid: coursesTable.cid,
        name: coursesTable.course_name,
        total: chapterCount,
        completedChapters: enrollCourseTable.completedChapters,
      })
      .from(enrollCourseTable)
      .innerJoin(coursesTable, eq(coursesTable.id, enrollCourseTable.courseId))
      .where(eq(enrollCourseTable.userEmail, email))
      .orderBy(desc(enrollCourseTable.id)),
    db
      .select({
        courseCid: quizAttemptTable.courseCid,
        courseName: coursesTable.course_name,
        chapterIndex: quizAttemptTable.chapterIndex,
        topicIndex: quizAttemptTable.topicIndex,
        topicName: quizAttemptTable.topicName,
        score: quizAttemptTable.score,
        total: quizAttemptTable.total,
      })
      .from(quizAttemptTable)
      // Inner join: a quiz on a deleted course can't be retaken or reviewed.
      .innerJoin(coursesTable, eq(coursesTable.cid, quizAttemptTable.courseCid))
      .where(eq(quizAttemptTable.userEmail, email))
      .orderBy(desc(quizAttemptTable.id)),
    db
      .select({ day: activityTable.day, count: activityTable.count })
      .from(activityTable)
      .where(eq(activityTable.userEmail, email))
      .orderBy(asc(activityTable.day)),
  ]);

  const courses = enrollments.map(({ completedChapters, ...course }) => {
    const completed = new Set(
      (Array.isArray(completedChapters) ? completedChapters : [])
        .map(Number)
        .filter((i) => Number.isInteger(i) && i >= 0 && i < course.total)
    ).size;
    return { ...course, completed, finished: course.total > 0 && completed === course.total };
  });

  return {
    stats: {
      coursesCreated: created.value,
      coursesJoined: courses.length,
      coursesFinished: courses.filter((course) => course.finished).length,
      chaptersCompleted: courses.reduce((sum, course) => sum + course.completed, 0),
      videosSaved: saved.value,
    },
    courses,
    quiz: summariseQuizzes(attempts),
    streak: computeStreak(activity.map((entry) => entry.day), today),
    activity,
    preferences,
  };
}

/** Everything stored about a learner, for "Download my data". */
export async function exportProfile(email) {
  const [users, preferences, coursesCreated, coursesJoined, savedVideos, quizAttempts, activity] =
    await Promise.all([
      db.select().from(usersTable).where(eq(usersTable.email, email)),
      getPreferences(email),
      db.select().from(coursesTable).where(eq(coursesTable.userEmail, email)),
      db
        .select({
          courseId: coursesTable.cid,
          courseName: coursesTable.course_name,
          completedChapters: enrollCourseTable.completedChapters,
        })
        .from(enrollCourseTable)
        .innerJoin(coursesTable, eq(coursesTable.id, enrollCourseTable.courseId))
        .where(eq(enrollCourseTable.userEmail, email)),
      db.select().from(savedVideoTable).where(eq(savedVideoTable.userEmail, email)),
      db.select().from(quizAttemptTable).where(eq(quizAttemptTable.userEmail, email)),
      db.select().from(activityTable).where(eq(activityTable.userEmail, email)),
    ]);

  return {
    exportedAt: new Date().toISOString(),
    account: { name: users[0]?.name ?? null, email },
    preferences,
    coursesCreated,
    coursesJoined,
    savedVideos,
    quizAttempts,
    activity,
  };
}

/**
 * Deletes everything stored about a learner, all or nothing (`db.batch` runs as
 * one transaction). Courses nobody else has joined go too. Courses that others
 * are studying stay, with the creator's email and goal removed.
 */
export async function deleteProfileData(email) {
  const mine = eq(coursesTable.userEmail, email);
  // Runs after this learner's own enrollments are gone, so any left are others'.
  const notJoined = notExists(
    db
      .select({ one: sql`1` })
      .from(enrollCourseTable)
      .where(eq(enrollCourseTable.courseId, coursesTable.id))
  );

  await db.batch([
    db.delete(enrollCourseTable).where(eq(enrollCourseTable.userEmail, email)),
    db.delete(savedVideoTable).where(eq(savedVideoTable.userEmail, email)),
    db.delete(quizAttemptTable).where(eq(quizAttemptTable.userEmail, email)),
    db.delete(activityTable).where(eq(activityTable.userEmail, email)),
    db.delete(learningPreferenceTable).where(eq(learningPreferenceTable.userEmail, email)),
    db.delete(quizTable).where(
      sql`${quizTable.courseCid} in ${db
        .select({ cid: coursesTable.cid })
        .from(coursesTable)
        .where(and(mine, notJoined))}`
    ),
    db.delete(coursesTable).where(and(mine, notJoined)),
    db
      .update(coursesTable)
      .set({ courseJson: sql`(${coursesTable.courseJson}::jsonb #- '{preferences,goal}')::json` })
      .where(and(mine, sql`${coursesTable.courseJson} -> 'preferences' is not null`)),
    db.update(coursesTable).set({ userEmail: null }).where(mine),
    db.delete(usersTable).where(eq(usersTable.email, email)),
  ]);
}
