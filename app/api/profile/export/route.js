import { NextResponse } from "next/server";
import { getCurrentEmail } from "@/lib/currentEmail";
import { exportProfile } from "@/lib/profile";

/** Everything stored about the logged-in user, as a JSON file download. */
export async function GET() {
  try {
    const email = await getCurrentEmail();
    if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    return new NextResponse(JSON.stringify(await exportProfile(email), null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="promptedu-my-data.json"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("profile export failed:", error);
    return NextResponse.json(
      { success: false, error: "Could not prepare your data." },
      { status: 500 }
    );
  }
}
