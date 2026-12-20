import React from "react";

function StatTiles({ stats, quiz }) {
  const tiles = [
    { label: "Courses joined", value: stats.coursesJoined },
    { label: "Courses finished", value: stats.coursesFinished },
    { label: "Chapters completed", value: stats.chaptersCompleted },
    {
      label: "Average quiz score",
      value: quiz.averagePercent === null ? "–" : `${quiz.averagePercent}%`,
    },
    { label: "Courses created", value: stats.coursesCreated },
    { label: "Videos saved", value: stats.videosSaved },
  ];

  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {tiles.map((tile) => (
        <div key={tile.label} className="flex flex-col rounded-xl border bg-card p-4">
          <dt className="text-xs text-muted-foreground">{tile.label}</dt>
          <dd className="mt-auto pt-2 text-2xl font-semibold">{tile.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default StatTiles;
