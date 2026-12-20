import React from "react";

/** The main action on a quiz screen, in the landing page's colours. */
export const GRADIENT_BUTTON =
  "bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md shadow-blue-600/20 hover:from-blue-700 hover:to-violet-700 dark:text-white";

/** Full-height page with a soft glow behind it, shared by every quiz screen. */
export function QuizShell({ children, className = "" }) {
  return (
    // `isolate` keeps the -z-10 glow in front of the page background.
    <div className={`relative isolate min-h-screen ${className}`}>
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[32rem] overflow-hidden [mask-image:linear-gradient(to_bottom,black_40%,transparent)]"
        aria-hidden
      >
        <div className="absolute -left-24 -top-40 h-96 w-96 rounded-full bg-blue-400/25 blur-3xl dark:bg-blue-600/20" />
        <div className="absolute -right-24 -top-32 h-96 w-96 rounded-full bg-violet-400/25 blur-3xl dark:bg-violet-600/20" />
      </div>
      {children}
    </div>
  );
}

/** Quiz text from the AI, with `backticked` parts shown as code. */
export function QuizText({ children }) {
  return String(children ?? "")
    .split(/`([^`]+)`/)
    .map((part, i) =>
      i % 2 === 1 ? (
        <code key={i} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.9em]">
          {part}
        </code>
      ) : (
        part
      )
    );
}
