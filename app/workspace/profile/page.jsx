"use client";
import React, { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { localDay } from "@/lib/streak";
import AccountControls from "./_components/AccountControls";
import ActivityCard from "./_components/ActivityCard";
import CourseProgress from "./_components/CourseProgress";
import PreferencesForm from "./_components/PreferencesForm";
import ProfileHeader from "./_components/ProfileHeader";
import QuizCard from "./_components/QuizCard";
import StatTiles from "./_components/StatTiles";

function UserProfile() {
  const [profile, setProfile] = useState(null);
  const [failed, setFailed] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      setFailed(false);
      const response = await fetch(`/api/profile?day=${localDay()}`);
      const result = await response.json();
      if (!result.success) throw new Error(result.error);
      setProfile(result.data);
    } catch (error) {
      console.error("Failed to load profile:", error);
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    loadProfile();
    // Logging in may still be moving guest courses onto the account.
    window.addEventListener("guest-data-claimed", loadProfile);
    return () => window.removeEventListener("guest-data-claimed", loadProfile);
  }, [loadProfile]);

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-5 md:p-7">
      <ProfileHeader />

      {failed ? (
        <div className="rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">Couldn&apos;t load your progress</p>
          <Button variant="outline" className="mt-4" onClick={loadProfile}>
            Try again
          </Button>
        </div>
      ) : !profile ? (
        <div className="space-y-6" aria-label="Loading your profile">
          <Skeleton className="h-24" />
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
      ) : (
        <>
          <StatTiles stats={profile.stats} quiz={profile.quiz} />
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <ActivityCard streak={profile.streak} activity={profile.activity} />
            <QuizCard quiz={profile.quiz} />
          </div>
          <CourseProgress courses={profile.courses} />
          <PreferencesForm initial={profile.preferences} />
        </>
      )}

      <AccountControls />
    </div>
  );
}

export default UserProfile;
