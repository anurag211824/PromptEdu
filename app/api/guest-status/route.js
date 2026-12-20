import { NextResponse } from "next/server";
import { count, eq } from "drizzle-orm";
import { db } from "@/config/db";
import { coursesTable } from "@/config/schema";
import { GUEST_MAX_COURSES } from "@/lib/guestLimits";
import { getOwner } from "@/lib/owner";

/**
 * How many free courses this visitor has used, so the UI can say so before
 * they fill in a form the server would refuse.
 */
export async function GET() {
  try {
    const owner = await getOwner();
    if (owner?.email) {
      return NextResponse.json({ success: true, isGuest: false });
    }

    let coursesUsed = 0;
    if (owner?.guestId) {
      const [row] = await db
        .select({ value: count() })
        .from(coursesTable)
        .where(eq(coursesTable.guestId, owner.guestId));
      coursesUsed = row.value;
    }

    return NextResponse.json({
      success: true,
      isGuest: true,
      coursesUsed,
      coursesLeft: Math.max(0, GUEST_MAX_COURSES - coursesUsed),
    });
  } catch (error) {
    console.error("guest-status failed:", error);
    return NextResponse.json(
      { success: false, error: "Could not check your free courses." },
      { status: 500 }
    );
  }
}
