"use client";
import React, { Suspense } from "react";
import { useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Sparkles } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import AddNewCourseDialog from "./AddNewCourseDialog";

function Banner() {
  const { user, isLoaded, isSignedIn } = useUser();
  const firstName = user?.firstName;
  const isGuest = isLoaded && !isSignedIn;

  // "/workspace?topic=…" comes from the landing page's topic box.
  const router = useRouter();
  const topic = useSearchParams().get("topic")?.trim().slice(0, 120);

  return (
    <div className="flex flex-col gap-5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 p-6 text-white md:flex-row md:items-center md:justify-between dark:from-blue-900 dark:to-indigo-950">
      <div>
        <h1 className="text-2xl font-bold">
          {isGuest
            ? "Turn any topic into a course"
            : `Welcome back${firstName ? `, ${firstName}` : ""}`}
        </h1>
        <p className="mt-1 text-sm text-blue-100">
          {isGuest
            ? "No account needed. Pick a topic and it's ready in about a minute."
            : "Learn, create and explore your favourite courses."}
        </p>
      </div>

      <AddNewCourseDialog
        initialTopic={topic}
        // Drop the topic from the URL, so a refresh doesn't reopen the form.
        onTopicUsed={() => router.replace("/workspace")}
      >
        <Button
          variant="secondary"
          className="shrink-0 text-blue-700 hover:text-blue-800 dark:text-white dark:hover:text-white"
        >
          <Sparkles aria-hidden />
          Create a course
        </Button>
      </AddNewCourseDialog>
    </div>
  );
}

// useSearchParams needs a Suspense boundary in the app router.
function WelcomeBanner() {
  return (
    <Suspense fallback={<div className="h-36 rounded-xl bg-muted" />}>
      <Banner />
    </Suspense>
  );
}

export default WelcomeBanner;
