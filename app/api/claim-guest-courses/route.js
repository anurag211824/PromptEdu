import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { claimGuestData } from "@/lib/claimGuest";
import { GUEST_COOKIE, getGuestId } from "@/lib/owner";

/**
 * Moves a visitor's guest courses and on-device progress onto their account
 * once they log in. Called by contexts/UserContext.jsx; safe to call when there
 * is nothing to move.
 *
 * Body (optional): { progress: { [cid]: number[] } }
 */
export async function POST(req) {
  try {
    const user = await currentUser();
    const email = user?.primaryEmailAddress?.emailAddress;
    if (!email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const guestId = await getGuestId();

    // Name and email come from Clerk, never from the request.
    const result = await claimGuestData({
      email,
      name: user.firstName,
      guestId,
      progress: body?.progress,
    });

    // The visitor is a real user now; don't keep acting as the guest.
    if (guestId) (await cookies()).delete(GUEST_COOKIE);

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error("claim-guest-courses failed:", error);
    return NextResponse.json(
      { success: false, error: "Could not move your courses to your account." },
      { status: 500 }
    );
  }
}
