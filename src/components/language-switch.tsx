"use client";

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLocaleAction } from "@/app/actions/locale";

/** Dansk | English toggle; the active language is not a link. */
export function LanguageSwitch({ className = "" }: { className?: string }) {
  const current = useLocale();
  const router = useRouter();
  const [pending, start] = useTransition();
  const choose = (l: "da" | "en") =>
    start(async () => {
      await setLocaleAction(l);
      router.refresh();
    });
  const opt = (l: "da" | "en", label: string) =>
    current === l ? (
      <span aria-current="true" className="font-semibold text-ink">{label}</span>
    ) : (
      <button type="button" lang={l} onClick={() => choose(l)} disabled={pending} className="link">
        {label}
      </button>
    );
  return (
    <div role="group" aria-label={current === "en" ? "Language" : "Sprog"} className={`flex items-center gap-2 text-sm ${className}`}>
      {opt("da", "Dansk")}
      <span aria-hidden="true" className="text-muted">|</span>
      {opt("en", "English")}
    </div>
  );
}
