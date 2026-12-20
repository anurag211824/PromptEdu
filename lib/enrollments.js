import { eq } from "drizzle-orm";
import { db } from "@/config/db";
import { enrollCourseTable } from "@/config/schema";

/**
 * Adds `isEnrolled` and `isStarted` to courses, so a card can offer "Enroll",
 * "Start learning" or "Continue". Both are false when there is no account.
 */
export async function withEnrollment(courses, email) {
  const rows = email
    ? await db
        .select({
          courseId: enrollCourseTable.courseId,
          completedChapters: enrollCourseTable.completedChapters,
        })
        .from(enrollCourseTable)
        .where(eq(enrollCourseTable.userEmail, email))
    : [];
  const completed = new Map(rows.map((row) => [row.courseId, row.completedChapters]));

  return courses.map((course) => ({
    ...course,
    isEnrolled: completed.has(course.id),
    isStarted: (completed.get(course.id)?.length ?? 0) > 0,
  }));
}
