import { db } from "@/config/db";
import { coursesTable } from "@/config/schema";
import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { withEnrollment } from "@/lib/enrollments";
import { getOwner, toPublicCourse } from "@/lib/owner";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const courseId = searchParams.get("courseId");
  if (courseId) {
    try {
      const result = await db
        .select()
        .from(coursesTable)
        .where(eq(coursesTable.cid, courseId));

      return NextResponse.json({
        success: true,
        data: toPublicCourse(result[0], await getOwner()),
      });
    } catch (error) {
      console.log(error);
      return NextResponse.json({ success: false, data: error.message });
    }
  }
  else{
    // The caller's own courses: by account email, or by guest cookie.
    const owner = await getOwner();
    if (!owner) return NextResponse.json({ success: true, data: [] });

    const result = await db
        .select()
        .from(coursesTable)
        .where(
          owner.email
            ? eq(coursesTable.userEmail, owner.email)
            : eq(coursesTable.guestId, owner.guestId)
        )
        .orderBy(desc(coursesTable.id));

      return NextResponse.json({
        success: true,
        data: await withEnrollment(
          result.map((course) => toPublicCourse(course, owner)),
          owner.email
        ),
      });
  }
}

// When we do: new URL(req.url). we are creating a JavaScript URL object from the request’s URL string.
// Example in App Router:
// If the request is: http://localhost:3000/api/courses?courseId=123

// then:
// const url = new URL(req.url), url becomes an instance of the URL class with these properties:

// url.href → "http://localhost:3000/api/courses?courseId=123"
// url.origin → "http://localhost:3000"
// url.pathname → "/api/courses"
// url.search → "?courseId=123"
// url.searchParams → a URLSearchParams object

// So we can do:
// url.searchParams.get("courseId") // "123"

// In short:
// new URL(req.url) returns a full URL object, which lets you easily read parts of
// the URL (pathname, query, etc.) without manually splitting strings.
