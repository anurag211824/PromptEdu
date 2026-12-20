import React from "react";
import Link from "next/link";
import Section from "./Section";

const quizHref = (topic) =>
  `/course/${topic.courseCid}/quiz?chapter=${topic.chapterIndex}&topic=${topic.topicIndex}` +
  `&topicName=${encodeURIComponent(topic.topicName ?? "")}`;

function TopicList({ title, topics, action }) {
  if (topics.length === 0) return null;
  return (
    <div>
      <h3 className="text-sm font-medium">{title}</h3>
      <ul className="mt-1 divide-y">
        {topics.map((topic) => (
          <li
            key={`${topic.courseCid}:${topic.chapterIndex}:${topic.topicIndex}`}
            className="flex items-center gap-3 py-2 text-sm"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate">{topic.topicName || "Untitled topic"}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {topic.courseName}
              </span>
            </span>
            <span className="tabular-nums text-muted-foreground">
              {topic.score}/{topic.total}
            </span>
            <Link href={quizHref(topic)} className="font-medium text-primary hover:underline">
              {action}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function QuizCard({ quiz }) {
  if (quiz.attempts === 0) {
    return (
      <Section title="Quizzes">
        <p className="text-sm text-muted-foreground">
          No quiz scores yet. Open any lesson and choose Quiz. Your strongest
          topics, and the ones to review, will show up here.
        </p>
      </Section>
    );
  }

  return (
    <Section
      title="Quizzes"
      description={`${quiz.attempts} taken, ${quiz.averagePercent}% on average. Topics are ranked by your latest try.`}
    >
      <div className="space-y-4">
        <TopicList title="Topics to review" topics={quiz.review} action="Retry" />
        <TopicList title="Strongest topics" topics={quiz.strong} action="Retake" />
        {quiz.review.length === 0 && quiz.strong.length === 0 && (
          <p className="text-sm text-muted-foreground">
            All your topics are in the middle so far. Score 80% or more to make one a
            strong topic.
          </p>
        )}
      </div>
    </Section>
  );
}

export default QuizCard;
