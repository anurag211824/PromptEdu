"use client";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useClerk } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const LoginPromptContext = createContext({
  promptLogin: () => {},
  openLogin: () => {},
});

/**
 * - `promptLogin({ title, description, redirectUrl })` explains why an account
 *   is needed, then offers sign-up or login. Use it when a visitor clicks
 *   something locked.
 * - `openLogin(redirectUrl)` goes straight to the login form. Use it for plain
 *   "Log in" buttons.
 *
 * Both bring the visitor back to `redirectUrl`, or to the page they were on.
 */
export const useLoginPrompt = () => useContext(LoginPromptContext);

// The explainer must be fully closed first: while it is open (and during its
// 200ms closing animation) it traps focus and blocks clicks on everything else,
// which would include Clerk's form.
const DIALOG_CLOSE_MS = 250;

const currentUrl = () => window.location.pathname + window.location.search;

export default function LoginPromptProvider({ children }) {
  const { openSignIn, openSignUp } = useClerk();
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState({});

  const openLogin = useCallback(
    (redirectUrl) => {
      const url = typeof redirectUrl === "string" ? redirectUrl : currentUrl();
      openSignIn({ forceRedirectUrl: url, signUpForceRedirectUrl: url });
    },
    [openSignIn]
  );

  const openRegister = useCallback(
    (url) => openSignUp({ forceRedirectUrl: url, signInForceRedirectUrl: url }),
    [openSignUp]
  );

  const promptLogin = useCallback(({ title, description, redirectUrl } = {}) => {
    setPrompt({ title, description, redirectUrl: redirectUrl ?? currentUrl() });
    setOpen(true);
  }, []);

  const closeThen = (action) => {
    setOpen(false);
    setTimeout(() => action(prompt.redirectUrl), DIALOG_CLOSE_MS);
  };

  const value = useMemo(() => ({ promptLogin, openLogin }), [promptLogin, openLogin]);

  return (
    <LoginPromptContext.Provider value={value}>
      {children}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{prompt.title ?? "Log in to continue"}</DialogTitle>
            <DialogDescription>
              {prompt.description ?? "This needs a free account."} Courses and
              progress from this browser come with you.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => closeThen(openLogin)}>
              Log in
            </Button>
            <Button onClick={() => closeThen(openRegister)}>Create free account</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </LoginPromptContext.Provider>
  );
}
