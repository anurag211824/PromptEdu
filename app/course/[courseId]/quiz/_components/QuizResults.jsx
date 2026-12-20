"use client";
import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Clock, RefreshCw, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatTimestamp } from "@/lib/formatTime";
import { GRADIENT_BUTTON, QuizShell, QuizText } from "./QuizShell";

const CONFETTI_COLORS = ["#3b82f6", "#8b5cf6", "#22c55e", "#f59e0b", "#ec4899"];

/** Brief burst of falling pieces, rendered only on a strong score. */
function Confetti({ count = 70 }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 1.2,
        duration: 2.2 + Math.random() * 1.4,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      })),
    [count]
  );

  return (
    <div aria-hidden>
      {pieces.map((p) => (
        <span
          key={p.id}
          className="quiz-confetti-piece"
          style={{
            left: `${p.left}%`,
            background: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  );
}

/** Animated circular score ring. */
function ScoreRing({ score, total }) {
  const radius = 78;
  const stroke = 12;
  const circumference = 2 * Math.PI * radius;
  const pct = total ? score / total : 0;
  const offset = circumference * (1 - pct);

  const color =
    pct >= 0.8 ? "#22c55e" : pct >= 0.5 ? "#f59e0b" : "#ef4444";

  return (
    <div className="relative h-48 w-48">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 180 180">
        <circle
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-muted"
        />
        <circle
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          className="quiz-ring-progress"
          style={{
            "--ring-circumference": circumference,
            "--ring-offset": offset,
            strokeDashoffset: circumference,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-bold tabular-nums">
          {Math.round(pct * 100)}%
        </span>
        <span className="text-sm text-muted-foreground">
          {score} of {total}
        </span>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, iconClass, label, value }) {
  return (
    <div className="rounded-xl border bg-background/60 p-3 text-center">
      <dt className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <Icon className={`h-3.5 w-3.5 ${iconClass}`} aria-hidden />
        {label}
      </dt>
      <dd className="mt-1 text-xl font-bold tabular-nums">{value}</dd>
    </div>
  );
}

function ReviewItem({ number, question, answer, delay }) {
  const correct = answer?.correct;

  return (
    <li
      className="animate-quiz-slide-up rounded-xl border bg-card p-4 md:p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start gap-3">
        <span
          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white ${
            correct ? "bg-green-600" : "bg-red-600"
          }`}
        >
          {correct ? (
            <Check className="h-3.5 w-3.5" aria-label="Correct" />
          ) : (
            <X className="h-3.5 w-3.5" aria-label="Wrong" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p className="whitespace-pre-wrap break-words font-medium">
            {number}. <QuizText>{question.question}</QuizText>
          </p>

          <dl className="mt-3 space-y-1.5 text-sm">
            {!correct && answer && (
              <div className="flex gap-2">
                <dt className="w-24 shrink-0 text-muted-foreground">Your answer</dt>
                <dd className="min-w-0 break-words text-red-700 dark:text-red-400">
                  <QuizText>{question.options[answer.chosen]}</QuizText>
                </dd>
              </div>
            )}
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 text-muted-foreground">
                {correct ? "Your answer" : "Right answer"}
              </dt>
              <dd className="min-w-0 break-words text-green-700 dark:text-green-400">
                <QuizText>{question.options[question.correctIndex]}</QuizText>
              </dd>
            </div>
          </dl>

          {question.explanation && (
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              <QuizText>{question.explanation}</QuizText>
            </p>
          )}
        </div>
      </div>
    </li>
  );
}

function QuizResults({
  topicName,
  questions,
  answers,
  score,
  elapsed,
  isSignedIn,
  onRetake,
  onNewQuestions,
  onBack,
}) {
  const total = questions.length;
  const mistakes = total - score;
  const pct = total ? score / total : 0;
  // Mistakes are what's worth reading, so start there when there are any.
  const [onlyMistakes, setOnlyMistakes] = useState(mistakes > 0);

  const message =
    pct === 1
      ? "Perfect score!"
      : pct >= 0.8
        ? "Great work, you know this topic well."
        : pct >= 0.5
          ? "Good start. Check your mistakes and try again."
          : "Read this topic once more, then try again.";

  const items = questions
    .map((question, i) => ({
      question,
      number: i + 1,
      answer: answers.find((a) => a.questionIndex === i),
    }))
    .filter((item) => !onlyMistakes || !item.answer?.correct);

  return (
    <QuizShell>
      {pct >= 0.8 && <Confetti />}

      <div className="mx-auto max-w-2xl px-4 py-8 md:py-12">
        <section className="animate-quiz-slide-up rounded-2xl border bg-card p-6 text-center shadow-sm md:p-8">
          <p className="text-sm text-muted-foreground">Quiz complete</p>
          {topicName && <h1 className="mt-1 text-xl font-bold md:text-2xl">{topicName}</h1>}

          <div className="my-6 flex justify-center">
            <ScoreRing score={score} total={total} />
          </div>
          <p className="text-lg font-semibold">{message}</p>

          <dl className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-3">
            <Stat icon={Check} iconClass="text-green-600 dark:text-green-400" label="Correct" value={score} />
            <Stat icon={X} iconClass="text-red-600 dark:text-red-400" label="Wrong" value={mistakes} />
            <Stat icon={Clock} iconClass="" label="Time" value={formatTimestamp(elapsed)} />
          </dl>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            {/* Retake is instant: the same cached questions, reset. */}
            <Button size="lg" className={GRADIENT_BUTTON} onClick={onRetake}>
              <RotateCcw aria-hidden />
              Retake
            </Button>
            {/* Regenerating replaces the cached set with fresh questions. */}
            <Button size="lg" variant="outline" onClick={onNewQuestions}>
              <RefreshCw aria-hidden />
              New questions
            </Button>
            <Button size="lg" variant="ghost" onClick={onBack}>
              <ArrowLeft aria-hidden />
              Back to the topic
            </Button>
          </div>

          {isSignedIn && (
            <p className="mt-5 text-sm text-muted-foreground">
              See all your scores on{" "}
              <Link
                href="/workspace/profile"
                className="font-medium text-foreground underline underline-offset-4"
              >
                your profile
              </Link>
              .
            </p>
          )}
        </section>

        <section className="mt-10">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Review your answers</h2>
            {mistakes > 0 && score > 0 && (
              <div className="flex rounded-lg border bg-muted p-1 text-sm">
                {[
                  { label: `Mistakes (${mistakes})`, value: true },
                  { label: `All (${total})`, value: false },
                ].map((tab) => (
                  <button
                    key={tab.label}
                    type="button"
                    aria-pressed={onlyMistakes === tab.value}
                    onClick={() => setOnlyMistakes(tab.value)}
                    className={`rounded-md px-3 py-1 transition-colors ${
                      onlyMistakes === tab.value
                        ? "bg-background font-medium shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <ol className="space-y-3">
            {items.map((item, i) => (
              <ReviewItem key={item.number} {...item} delay={Math.min(i * 45, 400)} />
            ))}
          </ol>
        </section>
      </div>
    </QuizShell>
  );
}

export default QuizResults;
