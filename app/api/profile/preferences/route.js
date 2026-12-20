import { NextResponse } from "next/server";
import { getCurrentEmail } from "@/lib/currentEmail";
import { getPreferences, savePreferences } from "@/lib/profile";

async function respond(action) {
  try {
    const email = await getCurrentEmail();
    if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ success: true, data: await action(email) });
  } catch (error) {
    console.error("preferences request failed:", error);
    return NextResponse.json(
      { success: false, error: "Could not load or save your preferences." },
      { status: 500 }
    );
  }
}

export async function GET() {
  return respond(getPreferences);
}

/** Body: { goal, level, language } */
export async function PUT(req) {
  const body = await req.json().catch(() => ({}));
  return respond((email) => savePreferences(email, body));
}
