import { currentUser } from "@clerk/nextjs/server";

/** The logged-in user's email, or null. */
export async function getCurrentEmail() {
  const user = await currentUser();
  return user?.primaryEmailAddress?.emailAddress ?? null;
}
