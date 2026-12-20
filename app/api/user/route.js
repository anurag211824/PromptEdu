import { NextResponse } from "next/server";
import { currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db } from "@/config/db";
import { usersTable } from "@/config/schema";

/**
 * Makes sure the logged-in user has a row in `users`. The name and email come
 * from the login, never from the request.
 */
export async function POST() {
  try {
    const clerkUser = await currentUser();
    const email = clerkUser?.primaryEmailAddress?.emailAddress;
    if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await db
      .insert(usersTable)
      .values({ name: clerkUser.firstName || email, email })
      .onConflictDoNothing({ target: usersTable.email });

    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));
    return NextResponse.json({ user, success: true });
  } catch (error) {
    console.error("Error creating user:", error);
    return NextResponse.json(
      { success: false, message: "Something went wrong" },
      { status: 500 }
    );
  }
}
