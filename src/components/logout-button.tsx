"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

/** Ends the session and returns to the login page. */
export function LogoutButton() {
  const [pending, setPending] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-secondary"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await authClient.signOut().catch(() => undefined);
        window.location.href = "/login";
      }}
    >
      {pending ? "Logger ud…" : "Log ud"}
    </button>
  );
}
