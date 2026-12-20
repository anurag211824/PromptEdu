import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/config/db";
import { coursesTable, quizAttemptTable } from "@/config/schema";
import { getCurrentEmail } from "@/lib/currentEmail";
import { recordActivity } from "@/lib/profile";
import { cleanDay } from "@/lib/streak";

const MAX_QUESTIONS = 50;
const isIndex = (value) => Number.isInteger(value) && value >= 0;

/**
 * Saves a finished quiz.
 * Body: { courseId, chapterIndex, topicIndex, topicName, score, total, day }
 */
export async function POST(req) {
  try {
    const email = await getCurrentEmail();
    if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { courseId, chapterIndex, topicIndex, topicName, score, total, day } =
      await req.json();

    const valid =
      typeof courseId === "string" &&
      [chapterIndex, topicIndex, score, total].every(isIndex) &&
      total >= 1 &&
      total <= MAX_QUESTIONS &&
      score <= total;
    if (!valid) {
      return NextResponse.json(
        { success: false, error: "That quiz result is not valid." },
        { status: 400 }
      );
    }

    const [course] = await db
      .select({ cid: coursesTable.cid })
      .from(coursesTable)
      .where(eq(coursesTable.cid, courseId));
    if (!course) {
      return NextResponse.json(
        { success: false, error: "Course not found." },
        { status: 404 }
      );
    }

    await db.insert(quizAttemptTable).values({
      userEmail: email,
      courseCid: courseId,
      chapterIndex,
      topicIndex,
      topicName: typeof topicName === "string" ? topicName.slice(0, 300) : null,
      score,
      total,
    });
    await recordActivity(email, cleanDay(day));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("quiz-attempts POST failed:", error);
    return NextResponse.json(
      { success: false, error: "Could not save your score." },
      { status: 500 }
    );
  }
}
