import { NextResponse } from "next/server";
import { clerkClient, currentUser } from "@clerk/nextjs/server";
import { getCurrentEmail } from "@/lib/currentEmail";
import { deleteProfileData, getProfile } from "@/lib/profile";
import { cleanDay } from "@/lib/streak";

const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });

/** GET /api/profile?day=YYYY-MM-DD (the learner's local day, for the streak) */
export async function GET(req) {
  try {
    const email = await getCurrentEmail();
    if (!email) return unauthorized();

    const day = cleanDay(new URL(req.url).searchParams.get("day"));
    return NextResponse.json({ success: true, data: await getProfile(email, day) });
  } catch (error) {
    console.error("profile GET failed:", error);
    return NextResponse.json(
      { success: false, error: "Could not load your profile." },
      { status: 500 }
    );
  }
}

/** Permanently deletes the account. Body: { confirm: "DELETE" } */
export async function DELETE(req) {
  try {
    const user = await currentUser();
    const email = user?.primaryEmailAddress?.emailAddress;
    if (!email) return unauthorized();

    const { confirm } = await req.json().catch(() => ({}));
    if (confirm !== "DELETE") {
      return NextResponse.json(
        { success: false, error: "Type DELETE to confirm." },
        { status: 400 }
      );
    }

    // Data first: if removing the login fails afterwards, the user can still
    // log in and try again. The other way round would strand their data.
    await deleteProfileData(email);
    const clerk = await clerkClient();
    await clerk.users.deleteUser(user.id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("profile DELETE failed:", error);
    return NextResponse.json(
      { success: false, error: "Could not finish deleting your account. Please try again." },
      { status: 500 }
    );
  }
}
