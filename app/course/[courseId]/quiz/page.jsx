"use client";
import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowLeft, ArrowRight, Check, Clock, Flame, X } from "lucide-react";
import { formatTimestamp } from "@/lib/formatTime";
import { localDay } from "@/lib/streak";
import { useUser } from "@clerk/nextjs";
import { toast } from "sonner";
import { useLoginPrompt } from "@/contexts/LoginPrompt";
import QuizResults from "./_components/QuizResults";
import { GRADIENT_BUTTON, QuizShell, QuizText } from "./_components/QuizShell";
import { QuizError, QuizLoading } from "./_components/QuizStatus";

const LETTERS = ["A", "B", "C", "D"];
// Right answers in a row worth pointing out.
const STREAK_FROM = 3;

/** How many of the latest answers in a row were right. */
function countStreak(answers) {
  let streak = 0;
  for (let i = answers.length - 1; i >= 0 && answers[i].correct; i--) streak += 1;
  return streak;
}

function QuizView() {
  const { courseId } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

  const chapter = searchParams.get("chapter");
  const topic = searchParams.get("topic");
  const topicName = searchParams.get("topicName") ?? "";
  // Fresh question sets need an account (the API refuses them for guests).
  const { isSignedIn } = useUser();
  const { promptLogin, openLogin } = useLoginPrompt();
  const [needsLogin, setNeedsLogin] = useState(false);

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [finished, setFinished] = useState(false);
  const [shake, setShake] = useState(false);
  const [confirmingExit, setConfirmingExit] = useState(false);
  const questionRef = useRef(null);
  const nextRef = useRef(null);
  const keepGoingRef = useRef(null);

  const startedAt = useRef(Date.now());
  const [elapsed, setElapsed] = useState(0);

  const restart = useCallback(() => {
    setCurrent(0);
    setSelected(null);
    setAnswers([]);
    setFinished(false);
    setElapsed(0);
    startedAt.current = Date.now();
  }, []);

  const loadQuiz = useCallback(
    async ({ refresh = false } = {}) => {
    try {
      setLoading(true);
      setError(null);
      setNeedsLogin(false);
      setQuestions([]);
      setCurrent(0);
      setSelected(null);
      setAnswers([]);
      setFinished(false);

      const response = await fetch("/api/generate-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          chapterIndex: Number(chapter),
          topicIndex: Number(topic),
          refresh,
        }),
      });
      const data = await response.json();

      if (data.success) {
        setQuestions(data.questions);
        setElapsed(0);
        startedAt.current = Date.now();
      } else {
        setError(data.error ?? "Could not build the quiz.");
        setNeedsLogin(data.code === "GUEST_LIMIT" || response.status === 401);
      }
    } catch (err) {
      console.error("Quiz load failed:", err);
      setError("Could not build the quiz. Please try again.");
    } finally {
      setLoading(false);
    }
    },
    [courseId, chapter, topic]
  );

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  // Running timer, stopped once the quiz is finished.
  useEffect(() => {
    if (loading || finished) return;
    const id = setInterval(
      () => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)),
      1000
    );
    return () => clearInterval(id);
  }, [loading, finished]);

  const question = questions[current];
  const answered = selected !== null;
  const isCorrect = answered && selected === question?.correctIndex;
  const score = answers.filter((a) => a.correct).length;

  const choose = useCallback(
    (index) => {
      if (selected !== null || !question) return;
      setSelected(index);
      const correct = index === question.correctIndex;
      if (!correct) {
        setShake(true);
        setTimeout(() => setShake(false), 500);
      }
      setAnswers((prev) => [...prev, { questionIndex: current, chosen: index, correct }]);
    },
    [selected, question, current]
  );

  // Scores feed the profile page. Losing one shouldn't interrupt the results.
  const saveScore = useCallback(async () => {
    if (!isSignedIn) return;
    try {
      const response = await fetch("/api/quiz-attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courseId,
          chapterIndex: Number(chapter),
          topicIndex: Number(topic),
          topicName,
          score,
          total: questions.length,
          day: localDay(),
        }),
      });
      const data = await response.json();
      if (!data.success) throw new Error(data.error);
    } catch (err) {
      console.error("Could not save the quiz score:", err);
      toast.error("Your score couldn't be saved to your profile.");
    }
  }, [isSignedIn, courseId, chapter, topic, topicName, score, questions.length]);

  const next = useCallback(() => {
    if (selected === null) return;
    if (current + 1 >= questions.length) {
      setFinished(true);
      window.scrollTo({ top: 0 });
      saveScore();
    } else {
      setCurrent((c) => c + 1);
      setSelected(null);
    }
  }, [selected, current, questions.length, saveScore]);

  // Keep keyboard and screen-reader users in place: onto "Next" once they have
  // answered, and back up to the question when a new one appears.
  useEffect(() => {
    if (selected !== null) nextRef.current?.focus({ preventScroll: true });
  }, [selected]);
  useEffect(() => {
    if (current === 0) return;
    window.scrollTo({ top: 0 });
    questionRef.current?.focus({ preventScroll: true });
  }, [current]);

  // Keyboard: 1-4 (or A-D) to answer, Enter/Space to advance.
  useEffect(() => {
    if (loading || finished || confirmingExit) return;

    const onKey = (event) => {
      // Leave shortcuts such as Ctrl+C alone; they are not an answer.
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const numeric = "1234".indexOf(event.key);
      const index = numeric !== -1 ? numeric : LETTERS.indexOf(event.key.toUpperCase());

      if (index !== -1) {
        event.preventDefault();
        choose(index);
      } else if (event.key === "Enter" || event.key === " ") {
        // A focused button already reacts to these keys by itself.
        if (event.target.closest?.("button:not(:disabled), a")) return;
        event.preventDefault();
        next();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [loading, finished, confirmingExit, choose, next]);

  const goBack = () => router.back();

  if (loading) return <QuizLoading topicName={topicName} />;

  if (error) {
    return (
      <QuizError
        error={error}
        onLogin={needsLogin && !isSignedIn ? () => openLogin() : undefined}
        onRetry={() => loadQuiz()}
        onBack={goBack}
      />
    );
  }

  if (finished) {
    return (
      <QuizResults
        topicName={topicName}
        questions={questions}
        answers={answers}
        score={score}
        elapsed={elapsed}
        isSignedIn={isSignedIn}
        onRetake={restart}
        onNewQuestions={() =>
          isSignedIn
            ? loadQuiz({ refresh: true })
            : promptLogin({
                title: "Log in for new questions",
                description:
                  "You can retake this quiz as often as you like. A fresh set of questions needs a free account.",
              })
        }
        onBack={goBack}
      />
    );
  }

  const streak = countStreak(answers);
  const isLast = current + 1 >= questions.length;

  return (
    <QuizShell>
      <header className="sticky top-0 z-20 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-3 md:px-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => (answers.length > 0 ? setConfirmingExit(true) : goBack())}
            aria-label="Exit quiz"
          >
            <ArrowLeft aria-hidden />
            <span className="hidden sm:inline">Exit</span>
          </Button>

          <p className="min-w-0 flex-1 truncate text-sm font-semibold">{topicName || "Quiz"}</p>

          <span className="flex items-center gap-1 text-sm tabular-nums text-muted-foreground">
            <Clock className="h-3.5 w-3.5" aria-hidden />
            <span className="sr-only">Time</span>
            {formatTimestamp(elapsed)}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-6 md:py-10">
        {/* One segment per question, coloured by how it went. */}
        <div
          role="progressbar"
          aria-label="Questions answered"
          aria-valuemin={0}
          aria-valuemax={questions.length}
          aria-valuenow={answers.length}
          className="flex gap-1.5"
        >
          {questions.map((_, i) => {
            const answer = answers[i];
            const tone = answer
              ? answer.correct
                ? "bg-green-500"
                : "bg-red-500"
              : i === current
                ? "bg-blue-500"
                : "bg-foreground/10";
            return (
              <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${tone}`} />
            );
          })}
        </div>

        <div className="mt-3 flex min-h-6 items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>
            Question {current + 1} of {questions.length}
          </span>
          <span className="flex items-center gap-3">
            {streak >= STREAK_FROM && (
              <span className="animate-quiz-pop flex items-center gap-1 font-medium text-orange-600 dark:text-orange-400">
                <Flame className="h-4 w-4" aria-hidden />
                {streak} in a row
              </span>
            )}
            {answers.length > 0 && <span>{score} correct</span>}
          </span>
        </div>

        <div key={current} className="animate-quiz-slide-up">
          <h1
            ref={questionRef}
            tabIndex={-1}
            className="mt-6 whitespace-pre-wrap break-words text-xl font-bold leading-snug outline-none md:text-2xl"
          >
            <QuizText>{question?.question}</QuizText>
          </h1>

          <ul className="mt-6 space-y-3">
            {question?.options.map((option, index) => {
              const isChosen = selected === index;
              const isAnswer = index === question.correctIndex;

              // Before answering: neutral. After: reveal correct, mark the
              // wrong pick, fade everything else back.
              let tone =
                "border-border shadow-sm hover:-translate-y-0.5 hover:border-blue-500 hover:shadow-md";
              let badge =
                "bg-muted text-muted-foreground group-hover:bg-blue-600 group-hover:text-white";
              let label = null;
              if (answered && isAnswer) {
                tone = "border-green-500 bg-green-500/10";
                badge = "bg-green-600 text-white";
                label = isChosen ? "Your answer" : "Right answer";
              } else if (answered && isChosen) {
                tone = "border-red-500 bg-red-500/10";
                badge = "bg-red-600 text-white";
                label = "Your answer";
              } else if (answered) {
                tone = "border-border opacity-60";
                badge = "bg-muted text-muted-foreground";
              }

              return (
                // The card colour sits underneath, so the tints stay readable.
                <li key={index} className="rounded-xl bg-card">
                  <button
                    type="button"
                    disabled={answered}
                    onClick={() => choose(index)}
                    className={`group flex w-full items-center gap-3 rounded-xl border-2 p-3.5 text-left transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30 disabled:cursor-default md:p-4 ${tone} ${
                      isChosen && !isAnswer && shake ? "animate-quiz-shake" : ""
                    } ${isAnswer && answered ? "animate-quiz-pop" : ""}`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold transition-colors ${badge}`}
                    >
                      {answered && isAnswer ? (
                        <Check className="h-4 w-4" aria-hidden />
                      ) : answered && isChosen ? (
                        <X className="h-4 w-4" aria-hidden />
                      ) : (
                        LETTERS[index]
                      )}
                    </span>
                    <span className="min-w-0 flex-1 break-words">
                      <QuizText>{option}</QuizText>
                    </span>
                    {label && (
                      <span
                        className={`shrink-0 text-xs font-medium ${
                          isAnswer
                            ? "text-green-700 dark:text-green-400"
                            : "text-red-700 dark:text-red-400"
                        }`}
                      >
                        {label}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {answered ? (
          // Sits under the options, or sticks to the bottom of a small screen,
          // so "Next" is always within reach.
          <div className="animate-quiz-slide-up sticky bottom-4 z-10 mt-5 rounded-xl bg-card shadow-lg">
            <div
              className={`flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center ${
                isCorrect
                  ? "border-green-500/50 bg-green-500/10"
                  : "border-red-500/50 bg-red-500/10"
              }`}
            >
              <div className="min-w-0 flex-1" role="status">
                <p
                  className={`font-semibold ${
                    isCorrect
                      ? "text-green-700 dark:text-green-400"
                      : "text-red-700 dark:text-red-400"
                  }`}
                >
                  {isCorrect ? "Correct!" : "Not quite"}
                </p>
                {question.explanation && (
                  <p className="mt-1 text-sm leading-relaxed">
                    <QuizText>{question.explanation}</QuizText>
                  </p>
                )}
              </div>
              <Button
                ref={nextRef}
                size="lg"
                onClick={next}
                className={`w-full shrink-0 sm:w-auto ${GRADIENT_BUTTON}`}
              >
                {isLast ? "See results" : "Next question"}
                <ArrowRight aria-hidden />
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-6 hidden text-center text-xs text-muted-foreground sm:block">
            Click an answer, or press A, B, C or D on your keyboard.
          </p>
        )}
      </main>

      <Dialog open={confirmingExit} onOpenChange={setConfirmingExit}>
        <DialogContent
          className="sm:max-w-sm"
          // Start on the safe choice, so a stray Enter doesn't leave the quiz.
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            keepGoingRef.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>Leave this quiz?</DialogTitle>
            <DialogDescription>
              You&apos;ve answered {answers.length} of {questions.length} questions. If you
              leave now, these answers won&apos;t be saved.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={goBack}>
              Leave quiz
            </Button>
            <Button
              ref={keepGoingRef}
              className={GRADIENT_BUTTON}
              onClick={() => setConfirmingExit(false)}
            >
              Keep going
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </QuizShell>
  );
}

export default function QuizPage() {
  return (
    <Suspense fallback={null}>
      <QuizView />
    </Suspense>
  );
}
