"use client";
import React, { useState } from "react";
import { useClerk } from "@clerk/nextjs";
import { Download, Loader2Icon, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Section from "./Section";

const CONFIRM_WORD = "DELETE";

function AccountControls() {
  const { signOut } = useClerk();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);

  const deleteAccount = async (e) => {
    e.preventDefault();
    if (typed !== CONFIRM_WORD) return;
    try {
      setDeleting(true);
      const response = await fetch("/api/profile", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: typed }),
      });
      const result = await response.json();
      if (!result.success) {
        toast.error(result.error ?? "Could not delete your account. Please try again.");
        setDeleting(false);
        return;
      }
    } catch (error) {
      console.error("Account deletion failed:", error);
      toast.error("Could not delete your account. Please try again.");
      setDeleting(false);
      return;
    }

    // The login no longer exists, so a failed sign-out only needs a fresh page.
    await signOut({ redirectUrl: "/" }).catch(() => window.location.assign("/"));
  };

  return (
    <Section title="Your data">
      <div className="flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <a href="/api/profile/export" download>
            <Download aria-hidden />
            Download my data
          </a>
        </Button>
        <Button
          variant="outline"
          className="text-destructive hover:text-destructive"
          onClick={() => {
            setTyped("");
            setOpen(true);
          }}
        >
          <Trash2 aria-hidden />
          Delete my account
        </Button>
      </div>

      <Dialog open={open} onOpenChange={(next) => !deleting && setOpen(next)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete your account?</DialogTitle>
            <DialogDescription>
              This permanently removes your login, progress, quiz scores, streak and
              saved videos. Courses you created are deleted too, unless other people
              have joined them. Those stay, without your details. This can&apos;t be
              undone.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={deleteAccount} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="confirm-delete">Type {CONFIRM_WORD} to confirm</Label>
              <Input
                id="confirm-delete"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoComplete="off"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={deleting}
                onClick={() => setOpen(false)}
              >
                Keep my account
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={deleting || typed !== CONFIRM_WORD}
              >
                {deleting && <Loader2Icon className="animate-spin" aria-hidden />}
                Delete account
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Section>
  );
}

export default AccountControls;
