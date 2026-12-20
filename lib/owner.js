import { currentUser } from "@clerk/nextjs/server";
import { cookies } from "next/headers";

/**
 * Who is making a request: a signed-in Clerk user, or an anonymous guest.
 *
 * Guests can try the product (create a couple of small courses, read them, take
 * their quizzes) before signing up. They are identified by a random id in an
 * httpOnly cookie, and their courses are moved to their account when they sign
 * in (see /api/claim-guest-courses).
 */

export const GUEST_COOKIE = "pe_guest";

const GUEST_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Reads the guest id from the cookie, ignoring anything that isn't a UUID. */
export async function getGuestId() {
  const store = await cookies();
  const value = store.get(GUEST_COOKIE)?.value;
  return value && UUID.test(value) ? value : null;
}

/**
 * Returns `{ email, guestId, isGuest }`, or null when the caller is neither
 * signed in nor already a guest. Pass `createGuest: true` to issue a guest
 * cookie when there is none (only where a guest is about to create something).
 */
export async function getOwner({ createGuest = false } = {}) {
  const user = await currentUser();
  const email = user?.primaryEmailAddress?.emailAddress;
  if (email) {
    return { email, guestId: null, isGuest: false, userId: user.id };
  }

  let guestId = await getGuestId();

  if (!guestId && createGuest) {
    guestId = crypto.randomUUID();
    const store = await cookies();
    store.set(GUEST_COOKIE, guestId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: GUEST_COOKIE_MAX_AGE,
    });
  }

  return guestId ? { email: null, guestId, isGuest: true } : null;
}

/** True when `owner` created `course` (by account email, or by guest id). */
export function ownsCourse(course, owner) {
  if (!course || !owner) return false;
  if (owner.email) return course.userEmail === owner.email;
  return Boolean(owner.guestId) && course.guestId === owner.guestId;
}

/**
 * A course row as it may be sent to the browser. The creator's email is
 * private, and guestId works like a password (whoever has it can act as that
 * guest), so neither may ever leave the server. The goal a course was made for
 * (`courseJson.preferences`) is personal too.
 */
export function toPublicCourse(course, owner) {
  if (!course) return course;
  const { userEmail, guestId, ...rest } = course;
  if (rest.courseJson?.preferences) {
    const { preferences, ...courseJson } = rest.courseJson;
    rest.courseJson = courseJson;
  }
  return { ...rest, isOwner: ownsCourse(course, owner) };
}

/** The caller's IP as reported by the proxy (Vercel sets x-forwarded-for). */
export function getClientIp(req) {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}
