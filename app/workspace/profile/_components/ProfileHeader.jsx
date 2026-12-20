"use client";
import React from "react";
import { useClerk, useUser } from "@clerk/nextjs";
import { Pencil } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

function ProfileHeader() {
  const { user } = useUser();
  const { openUserProfile } = useClerk();

  if (!user) return <Skeleton className="h-20" />;

  const email = user.primaryEmailAddress?.emailAddress ?? "";
  const name = user.fullName || "Your profile";
  const joined = user.createdAt?.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  return (
    <header className="flex flex-wrap items-center gap-4">
      <Avatar className="size-16">
        <AvatarImage src={user.imageUrl} alt="" />
        <AvatarFallback className="text-xl">
          {(user.fullName || email).charAt(0).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1 basis-48">
        <h1 className="break-words text-2xl font-bold">{name}</h1>
        <p className="break-all text-sm text-muted-foreground">{email}</p>
        {joined && <p className="text-sm text-muted-foreground">Joined {joined}</p>}
      </div>
      <Button variant="outline" onClick={() => openUserProfile()}>
        <Pencil aria-hidden />
        Edit profile
      </Button>
    </header>
  );
}

export default ProfileHeader;
