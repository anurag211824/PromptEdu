"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLoginPrompt } from "@/contexts/LoginPrompt";

// Per visit (sessionStorage), so closing it is respected without hiding the
// risk of losing a course forever.
const DISMISSED_KEY = "promptedu-guest-reminder-closed";

function wasDismissed() {
  try {
    return sessionStorage.getItem(DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

/** A closable bar for visitors who have a course but no account yet. */
export default function GuestReminder() {
  const pathname = usePathname();
  const { isLoaded, isSignedIn } = useUser();
  const { openLogin } = useLoginPrompt();
  const [coursesUsed, setCoursesUsed] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  // Re-checked on navigation, because creating a course moves to a new page.
  useEffect(() => {
    if (!isLoaded || isSignedIn) return;
    if (wasDismissed()) {
      setDismissed(true);
      return;
    }

    let cancelled = false;
    fetch("/api/guest-status")
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setCoursesUsed(data.coursesUsed ?? 0);
      })
      .catch((error) => console.error("Could not check guest courses:", error));
    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, pathname]);

  if (!isLoaded || isSignedIn || dismissed || coursesUsed === 0) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISSED_KEY, "1");
    } catch {
      // It stays closed until the next page load instead.
    }
  };

  return (
    <div
      role="status"
      className="flex shrink-0 items-center gap-3 border-b bg-blue-500/10 px-4 py-2 text-sm"
    >
      <p className="min-w-0 flex-1">
        {coursesUsed === 1 ? "Your course is" : "Your courses are"} saved only in
        this browser. Log in to keep {coursesUsed === 1 ? "it" : "them"}.
      </p>
      <Button size="sm" onClick={() => openLogin()}>
        Log in
      </Button>
      <Button variant="ghost" size="icon" onClick={dismiss} aria-label="Close reminder">
        <X />
      </Button>
    </div>
  );
}
