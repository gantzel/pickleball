"use client";
import { useT } from "@/lib/i18n-react";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";

/** The avatar in the header: opens a small menu with the profile and Log ud. */
export function UserMenu({ name, email, children }: { name: string; email: string; children: React.ReactNode }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        className="rounded-full"
        aria-label={t("Din konto")}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {children}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-30 mt-2 w-56 overflow-hidden rounded-[12px] border border-line bg-white py-1 shadow-lg">
          <div className="border-b border-line px-4 py-3">
            <p className="truncate font-semibold">{name}</p>
            <p className="truncate text-sm text-muted">{email}</p>
          </div>
          <Link href="/profil" role="menuitem" className="block px-4 py-2.5 hover:bg-court-soft" onClick={() => setOpen(false)}>
            {t("Profil")}
          </Link>
          <button
            type="button"
            role="menuitem"
            disabled={pending}
            className="block w-full px-4 py-2.5 text-left hover:bg-court-soft"
            onClick={async () => {
              setPending(true);
              await authClient.signOut().catch(() => undefined);
              window.location.href = "/login";
            }}
          >
            {pending ? t("Logger ud…") : t("Log ud")}
          </button>
        </div>
      )}
    </div>
  );
}
