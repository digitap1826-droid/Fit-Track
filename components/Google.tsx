import { useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { Button } from "./ui/button";
export default function Google({ db }: { db: SupabaseClient | null }) {
  const [pending, set] = useState(false),
    [error, show] = useState("");
  if (!db)
    return (
      <p>
        Google sign-in requires a configured Supabase project. This preview uses
        local demo data.
      </p>
    );
  async function login() {
    if (!db || pending) return;
    set(true);
    show("");
    try {
      const { error } = await db.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: window.location.origin + "/",
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) throw error;
    } catch {
      show(
        "Unable to open Google sign-in. Check your connection and try again.",
      );
      set(false);
    }
  }
  return (
    <>
      <Button variant="google" disabled={pending} onClick={login}>
        <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.09-1.92 3.27-4.75 3.27-8.1Z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.99.66-2.25 1.05-3.71 1.05-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.15a11 11 0 0 0 0 9.88Z"
          />
          <path
            fill="#EA4335"
            d="M12 5.37c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.6 10.6 0 0 0 12 1a11 11 0 0 0-9.85 6.06L5.84 9.9A6.55 6.55 0 0 1 12 5.37Z"
          />
        </svg>
        {pending ? "Opening Google…" : "Continue with Google"}
      </Button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
