import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Guests can create a couple of courses, read them and take their quizzes, and
// browse Explore, without an account. Everything else (saved videos, video
// search, my learning, billing) still needs a login. The API routes below do
// their own checks through lib/owner.js, because being public here only means
// "no login required".
const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/sign-up(.*)",

  // Pages a guest uses to create and read courses.
  "/workspace",
  "/workspace/explore",
  "/workspace/edit-course/(.*)",
  "/workspace/view-course/(.*)",
  "/course/:courseId",
  "/course/:courseId/quiz",

  // APIs behind those pages.
  "/api/courses",
  "/api/get-all-courses",
  "/api/guest-status",
  "/api/suggest-description",
  "/api/generate-course-layout",
  "/api/generate-course-content",
  "/api/regenerate-chapters",
  "/api/generate-quiz",
]);

export default clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
