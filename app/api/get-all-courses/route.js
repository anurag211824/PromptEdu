import { db } from "@/config/db";
import { coursesTable } from "@/config/schema";
import { and, desc, isNull, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getCurrentEmail } from "@/lib/currentEmail";
import { withEnrollment } from "@/lib/enrollments";

// True once lessons exist. Older courses stored them as an object or a string.
const hasContent = sql`case json_typeof(${coursesTable.courseContent})
  when 'array' then json_array_length(${coursesTable.courseContent}) > 0
  when 'object' then ${coursesTable.courseContent}::text not in ('{}', '{ }')
  when 'string' then true
  else false
end`;

/**
 * Courses for the Explore page. This is public, so it returns only what a card
 * shows: no creator email, no guest id, and not the lessons themselves.
 *
 * Courses without lessons are left out (there is nothing to read yet), and so
 * are guests' courses until their creator logs in and claims them. Courses whose
 * creator deleted their account have no owner at all, and stay listed.
 *
 * Logged-in learners also get which of them they have joined.
 */
export async function GET() {
  try {
    const [email, courses] = await Promise.all([
      getCurrentEmail(),
      db
        .select({
          id: coursesTable.id,
          cid: coursesTable.cid,
          course_name: coursesTable.course_name,
          course_description: coursesTable.course_description,
          chapters_number: coursesTable.chapters_number,
          difficulty: coursesTable.difficulty,
          category: coursesTable.category,
          bannerImageUrl: coursesTable.bannerImageUrl,
        })
        .from(coursesTable)
        .where(and(isNull(coursesTable.guestId), hasContent))
        .orderBy(desc(coursesTable.id)),
    ]);

    return NextResponse.json({
      success: true,
      data: await withEnrollment(
        courses.map((course) => ({ ...course, hasContent: true })),
        email
      ),
    });
  } catch (error) {
    console.error("Error fetching courses:", error);
    return NextResponse.json({ error: "Failed to fetch courses" }, { status: 500 });
  }
}
