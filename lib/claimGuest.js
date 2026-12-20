import { and, eq, inArray, isNull } from "drizzle-orm";
import { db } from "@/config/db";
import { coursesTable, enrollCourseTable, usersTable } from "@/config/schema";

const MAX_COURSES = 50;
const MAX_CHAPTERS = 1000;

/**
 * Cleans the browser's `{ [cid]: [chapterIndex, ...] }` progress map. It comes
 * from localStorage, so nothing about its shape can be trusted.
 */
export function cleanProgress(progress) {
  const clean = new Map();
  if (!progress || typeof progress !== "object" || Array.isArray(progress)) {
    return clean;
  }

  for (const [cid, chapters] of Object.entries(progress).slice(0, MAX_COURSES)) {
    if (!cid || cid.length > 100 || !Array.isArray(chapters)) continue;
    const indexes = chapters
      .slice(0, MAX_CHAPTERS)
      .filter((i) => Number.isInteger(i) && i >= 0);
    if (indexes.length > 0) clean.set(cid, [...new Set(indexes)]);
  }
  return clean;
}

/**
 * Moves everything a visitor did as a guest onto their account:
 * - courses they created become theirs, and they are enrolled in them;
 * - chapters they completed on this device are added to their saved progress
 *   (never removed from it), enrolling them where needed.
 *
 * Safe to call again: a second call finds nothing left to move.
 */
export async function claimGuestData({ email, name, guestId, progress }) {
  const completed = cleanProgress(progress);
  if (!guestId && completed.size === 0) return { claimed: 0, enrolled: 0 };

  // courses.userEmail and enrollCourse.userEmail reference users.email.
  await db
    .insert(usersTable)
    .values({ name: name || email, email })
    .onConflictDoNothing({ target: usersTable.email });

  const columns = {
    id: coursesTable.id,
    cid: coursesTable.cid,
    courseContent: coursesTable.courseContent,
  };

  const claimed = guestId
    ? await db
        .update(coursesTable)
        .set({ userEmail: email, guestId: null })
        .where(and(eq(coursesTable.guestId, guestId), isNull(coursesTable.userEmail)))
        .returning(columns)
    : [];

  const inProgress =
    completed.size > 0
      ? await db
          .select(columns)
          .from(coursesTable)
          .where(inArray(coursesTable.cid, [...completed.keys()]))
      : [];

  // One entry per course, even when it was both created and read here.
  const courses = new Map([...claimed, ...inProgress].map((c) => [c.cid, c]));
  let enrolled = 0;

  for (const course of courses.values()) {
    const total = Array.isArray(course.courseContent) ? course.courseContent.length : 0;
    if (total === 0) continue; // No lessons yet, so nothing to enroll in.

    const chapters = (completed.get(course.cid) ?? []).filter((i) => i < total);
    const mine = and(
      eq(enrollCourseTable.courseId, course.id),
      eq(enrollCourseTable.userEmail, email)
    );
    const [existing] = await db.select().from(enrollCourseTable).where(mine);

    if (!existing) {
      await db.insert(enrollCourseTable).values({
        courseId: course.id,
        userEmail: email,
        completedChapters: chapters,
      });
      enrolled += 1;
    } else if (chapters.length > 0) {
      const saved = Array.isArray(existing.completedChapters)
        ? existing.completedChapters.map(Number)
        : [];
      await db
        .update(enrollCourseTable)
        .set({ completedChapters: [...new Set([...saved, ...chapters])] })
        .where(mine);
    }
  }

  return { claimed: claimed.length, enrolled };
}
