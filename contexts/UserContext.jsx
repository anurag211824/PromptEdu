"use client";
import { useUser } from "@clerk/nextjs";
import { createContext, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { clearGuestProgress, getAllGuestProgress } from "@/lib/guestProgress";

export const UserContext = createContext();

const UserProvider = ({ children }) => {
  const [userDetails, setUserDetails] = useState();
  const { user } = useUser();
  // Clerk hands back a new `user` object on every refresh (and React runs
  // effects twice in development), but this only needs to happen once per login.
  const syncedUserId = useRef(null);
  const CreateUser = async () => {
    // Absolute path: a relative "api/user" resolved against nested pages
    // (e.g. /course/abc/api/user) and 404'd.
    const response = await fetch("/api/user", { method: "POST" });

    const data = await response.json();

    if (data.success) {
      setUserDetails(data.user);
      await claimGuestData();
    }
  };

  // Courses made before logging in belong to the guest cookie, and completed
  // chapters live in this browser. Move both onto the account.
  const claimGuestData = async () => {
    try {
      const progress = getAllGuestProgress();
      const response = await fetch("/api/claim-guest-courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ progress }),
      });
      const data = await response.json();
      // On failure the cookie and the progress stay put, so the next page load
      // tries again.
      if (!data.success) return;

      clearGuestProgress();
      if (data.claimed > 0) {
        toast.success(
          data.claimed === 1
            ? "Your course has been saved to your account"
            : `${data.claimed} courses saved to your account`
        );
      }
      if (data.claimed > 0 || Object.keys(progress).length > 0) {
        // Let pages showing guest data reload it from the account.
        window.dispatchEvent(new CustomEvent("guest-data-claimed"));
      }
    } catch (error) {
      console.error("Could not move guest courses:", error);
    }
  };
  useEffect(() => {
    if (!user) {
      syncedUserId.current = null;
      return;
    }
    if (syncedUserId.current === user.id) return;
    syncedUserId.current = user.id;
    CreateUser();
  }, [user]);
  return (
    <UserContext.Provider value={{ userDetails, setUserDetails }}>
      {children}
    </UserContext.Provider>
  );
};

export default UserProvider;
