"use client";
import React, { useMemo } from "react";
import { Flame } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { addDays, localDay } from "@/lib/streak";
import Section from "./Section";

const WEEKS = 16;

// One blue, getting stronger with more activity: darker on the light theme,
// brighter on the dark one.
const LEVELS = [
  "bg-muted",
  "bg-[#84b9f3] dark:bg-[#1757ac]",
  "bg-[#338ced] dark:bg-[#2370cd]",
  "bg-[#1b64be] dark:bg-[#519ced]",
  "bg-[#0e3d7e] dark:bg-[#9dc8f7]",
];
const levelFor = (count) => Math.min(count, LEVELS.length - 1);

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
// Noon, so no time zone can shift it onto a neighbouring day.
const toDate = (day) => new Date(`${day}T12:00:00`);

/** Weeks as columns, Sunday first, ending with the week that contains today. */
function buildWeeks(activity, today) {
  const counts = new Map(activity.map((entry) => [entry.day, entry.count]));
  const lastSunday = addDays(today, -toDate(today).getDay());

  return Array.from({ length: WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const day = addDays(lastSunday, (w - WEEKS + 1) * 7 + d);
      return { day, count: counts.get(day) ?? 0, isFuture: day > today };
    })
  );
}

function ActivityCard({ streak, activity }) {
  const today = localDay();
  const weeks = useMemo(() => buildWeeks(activity, today), [activity, today]);
  const activeDays = weeks.flat().filter((cell) => cell.count > 0).length;

  const message =
    streak.current === 0
      ? "Finish a chapter or a quiz to start a streak."
      : streak.activeToday
        ? "You've studied today. Come back tomorrow to keep it going."
        : "Finish a chapter or a quiz today to keep it going.";

  return (
    <Section title="Streak">
      <div className="flex items-center gap-3">
        <Flame
          className={`h-8 w-8 ${streak.current > 0 ? "text-orange-500" : "text-muted-foreground"}`}
          aria-hidden
        />
        <div>
          <p className="text-2xl font-semibold">{plural(streak.current, "day")}</p>
          <p className="text-xs text-muted-foreground">
            Longest: {plural(streak.longest, "day")}
          </p>
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{message}</p>

      <TooltipProvider delayDuration={0}>
        <div
          role="img"
          aria-label={`Active on ${plural(activeDays, "day")} in the last ${WEEKS} weeks`}
          className="mt-5 grid max-w-sm grid-flow-col grid-rows-7 gap-[3px]"
        >
          {weeks.flat().map(({ day, count, isFuture }) =>
            isFuture ? (
              <span key={day} />
            ) : (
              <Tooltip key={day}>
                <TooltipTrigger asChild>
                  <span className={`aspect-square rounded-[3px] ${LEVELS[levelFor(count)]}`} />
                </TooltipTrigger>
                <TooltipContent>
                  {count === 0 ? "Nothing finished" : `${count} finished`} on{" "}
                  {toDate(day).toLocaleDateString(undefined, {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  })}
                </TooltipContent>
              </Tooltip>
            )
          )}
        </div>
      </TooltipProvider>

      <div className="mt-3 flex max-w-sm items-center justify-between text-xs text-muted-foreground">
        <span>Last {WEEKS} weeks</span>
        <span className="flex items-center gap-1" aria-hidden>
          Less
          {LEVELS.map((level) => (
            <span key={level} className={`h-2.5 w-2.5 rounded-[2px] ${level}`} />
          ))}
          More
        </span>
      </div>
    </Section>
  );
}

export default ActivityCard;
