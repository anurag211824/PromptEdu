"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Where a visitor starts: type a topic, and the create-course form opens on the
 * dashboard with it filled in. No account needed.
 */
function TopicBox({ id, buttonVariant, buttonClassName = "" }) {
  const router = useRouter();
  const [topic, setTopic] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const name = topic.trim();
    if (name) router.push(`/workspace?topic=${encodeURIComponent(name)}`);
  };

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-xl flex-col gap-3 sm:flex-row">
      <label htmlFor={id} className="sr-only">
        What do you want to learn?
      </label>
      <Input
        id={id}
        value={topic}
        onChange={(e) => setTopic(e.target.value)}
        placeholder="What do you want to learn?"
        maxLength={120}
        required
        autoComplete="off"
        className="h-11 bg-background sm:flex-1 text-base text-foreground dark:bg-background"
      />
      <Button
        type="submit"
        size="lg"
        variant={buttonVariant}
        className={`group h-11 ${buttonClassName}`}
      >
        Create course
        <ArrowRight className="transition-transform group-hover:translate-x-1" aria-hidden />
      </Button>
    </form>
  );
}

export default TopicBox;
