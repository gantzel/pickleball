"use client";

import { useState, useTransition } from "react";
import { setSignupOpenAction } from "@/app/actions/admin";
import { useT } from "@/lib/i18n-react";

export function SignupToggle({ open }: { open: boolean }) {
  const t = useT();
  const [busy, start] = useTransition();
  const [note, setNote] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="max-w-md">
        <h2 className="text-lg font-semibold">{t("Oprettelse af nye konti")}</h2>
        <p className="mt-1 text-sm text-muted">
          {open
            ? t("Åben: alle kan oprette en profil. Nye medlemmer skal stadig godkendes.")
            : t("Lukket: \"Opret konto\" viser en \"Kommer snart\"-side, og ingen kan oprette en profil.")}
        </p>
        {note && <p role="status" className="mt-2 text-sm font-medium text-court">{note}</p>}
      </div>
      <button
        type="button"
        className={`btn ${open ? "btn-secondary" : "btn-primary"}`}
        disabled={busy}
        onClick={() => {
          if (!confirm(open ? t("Luk for nye konti?") : t("Åbn for nye konti? Så kan alle oprette en profil."))) return;
          start(async () => {
            const r = await setSignupOpenAction(!open);
            setNote(r.message ? t(r.message) : null);
          });
        }}
      >
        {open ? t("Luk for nye konti") : t("Åbn for nye konti")}
      </button>
    </div>
  );
}
