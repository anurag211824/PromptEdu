import React from "react";
import Link from "next/link";
import { Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import Section from "./Section";

function CourseProgress({ courses }) {
  if (courses.length === 0) {
    return (
      <Section title="Your courses">
        <p className="text-sm text-muted-foreground">
          You haven&apos;t joined a course yet.{" "}
          <Link href="/workspace/explore" className="font-medium text-primary hover:underline">
            Explore courses
          </Link>{" "}
          or create your own.
        </p>
      </Section>
    );
  }

  return (
    <Section
      title="Your courses"
      description="Complete every chapter of a course to get its certificate."
    >
      <ul className="divide-y">
        {courses.map((course) => {
          const percent = course.total ? Math.round((course.completed / course.total) * 100) : 0;
          return (
            <li key={course.cid} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="truncate font-medium">{course.name || "Untitled course"}</p>
                <div className="mt-2 flex items-center gap-3">
                  <Progress
                    value={percent}
                    className="h-1.5 flex-1"
                    aria-label={`${course.name || "Course"} progress`}
                  />
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {course.completed} of {course.total} chapters
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                {course.finished && (
                  <Button asChild size="sm">
                    <Link href={`/course/${course.cid}/certificate`}>
                      <Award aria-hidden />
                      Certificate
                    </Link>
                  </Button>
                )}
                <Button asChild size="sm" variant="outline">
                  <Link href={`/course/${course.cid}`}>
                    {course.finished ? "Review" : course.completed > 0 ? "Continue" : "Start"}
                  </Link>
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

export default CourseProgress;
