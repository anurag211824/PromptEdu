"use client";
import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useClerk, useUser } from "@clerk/nextjs";
import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getChapters, getCompletedChapters } from "../../_components/courseContent";

/** A printable certificate for a course with every chapter marked complete. */
function Certificate() {
  const { courseId } = useParams();
  const { user, isLoaded } = useUser();
  const { openUserProfile } = useClerk();
  const [courseInfo, setCourseInfo] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch(`/api/enroll-course?courseId=${encodeURIComponent(courseId)}`)
      .then((res) => res.json())
      .then((result) => {
        if (!result.success) throw new Error("Request failed");
        setCourseInfo(result.data);
      })
      .catch((error) => {
        console.error("Failed to load certificate:", error);
        setFailed(true);
      });
  }, [courseId]);

  const total = getChapters(courseInfo).length;
  const completed = new Set(getCompletedChapters(courseInfo).filter((i) => i < total)).size;
  const isFinished = total > 0 && completed === total;
  const courseName = courseInfo?.[0]?.courses?.course_name;
  const name = user?.fullName;

  let content;
  if (failed) {
    content = <Message title="Couldn't load this certificate" body="Please refresh the page." />;
  } else if (!courseInfo || !isLoaded) {
    content = <Skeleton className="aspect-[1.414] w-full" />;
  } else if (!isFinished) {
    content = (
      <Message
        title="Not finished yet"
        body={
          total > 0 && courseInfo.length > 0
            ? `You've completed ${completed} of ${total} chapters. Complete the rest to get your certificate.`
            : "Join this course and complete every chapter to get its certificate."
        }
        action={
          <Button asChild>
            <Link href={`/course/${courseId}`}>Open the course</Link>
          </Button>
        }
      />
    );
  } else if (!name) {
    content = (
      <Message
        title="Add your name first"
        body="Your certificate needs a name to print on it."
        action={<Button onClick={() => openUserProfile()}>Add my name</Button>}
      />
    );
  } else {
    content = (
      // Fixed light colours: it's a document to print, whatever the app's theme.
      <article className="certificate flex aspect-[1.414] w-full flex-col items-center justify-between rounded-lg border-8 border-double border-blue-700 bg-white p-[6%] text-center text-slate-900">
        <Image
          src="/logo.svg"
          alt="PromptEdu"
          width={150}
          height={46}
          className="h-auto w-[clamp(70px,17vw,150px)]"
          priority
        />
        <div className="w-full">
          <p className="text-[clamp(0.7rem,1.6vw,1rem)] text-slate-600">Certificate of completion</p>
          <p className="mt-[3%] break-words text-[clamp(1.4rem,5vw,3rem)] font-bold leading-tight">
            {name}
          </p>
          <p className="mt-[3%] text-[clamp(0.7rem,1.6vw,1rem)] text-slate-600">
            completed all {total} chapters of
          </p>
          <h1 className="mt-[1.5%] break-words text-[clamp(1rem,3vw,1.75rem)] font-semibold leading-snug text-blue-800">
            {courseName}
          </h1>
        </div>
        <p className="text-[clamp(0.65rem,1.4vw,0.875rem)] text-slate-600">
          Issued{" "}
          {new Date().toLocaleDateString(undefined, {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      </article>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Only affects printing: one landscape page with just the certificate. */}
      <style>{`@media print {
        @page { size: A4 landscape; margin: 10mm; }
        html, body { background: #fff !important; }
        .certificate { print-color-adjust: exact; -webkit-print-color-adjust: exact; max-height: 188mm; }
      }`}</style>

      <header className="flex h-14 items-center justify-between border-b px-3 md:px-4 print:hidden">
        <Button asChild variant="ghost" size="sm">
          <Link href="/workspace/profile">
            <ArrowLeft aria-hidden />
            Profile
          </Link>
        </Button>
        {isFinished && name && (
          <Button size="sm" onClick={() => window.print()}>
            <Printer aria-hidden />
            Print or save as PDF
          </Button>
        )}
      </header>
      <main className="mx-auto max-w-4xl p-5 md:p-8 print:max-w-none print:p-0">{content}</main>
    </div>
  );
}

function Message({ title, body, action }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed p-12 text-center">
      <h1 className="text-lg font-semibold">{title}</h1>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export default Certificate;
