import React from "react";
import { ArrowLeft, CircleAlert, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GRADIENT_BUTTON, QuizShell } from "./QuizShell";

/** Shown while the questions are written; shaped like the question to come. */
export function QuizLoading({ topicName }) {
  return (
    <QuizShell className="flex flex-col items-center justify-center px-5 py-10">
      <div className="flex flex-col items-center text-center" role="status">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-600/25">
          <Sparkles className="h-7 w-7 animate-pulse" aria-hidden />
        </span>
        <p className="mt-5 text-xl font-bold">Building your quiz</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Writing 10 questions{topicName ? ` about “${topicName}”` : ""}…
        </p>
      </div>

      <div className="mt-10 w-full max-w-xl space-y-3" aria-hidden>
        <Skeleton className="mb-5 h-6 w-3/4" />
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-14 rounded-xl" />
        ))}
      </div>
    </QuizShell>
  );
}

export function QuizError({ error, onLogin, onRetry, onBack }) {
  return (
    <QuizShell className="flex items-center justify-center px-5">
      <div className="flex w-full max-w-md flex-col items-center rounded-2xl border bg-card p-8 text-center shadow-sm">
        <CircleAlert className="h-10 w-10 text-muted-foreground" aria-hidden />
        <h1 className="mt-4 text-lg font-semibold">Couldn&apos;t build the quiz</h1>
        <p className="mt-1 text-sm text-muted-foreground">{error}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {onLogin ? (
            <Button className={GRADIENT_BUTTON} onClick={onLogin}>
              Log in
            </Button>
          ) : (
            <Button className={GRADIENT_BUTTON} onClick={onRetry}>
              <RefreshCw aria-hidden />
              Try again
            </Button>
          )}
          <Button variant="outline" onClick={onBack}>
            <ArrowLeft aria-hidden />
            Back
          </Button>
        </div>
      </div>
    </QuizShell>
  );
}
