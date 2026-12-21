"use client";
import { useT } from "@/lib/i18n-react";
import { useFormStatus } from "react-dom";

export function SubmitButton({ children, pendingLabel, className = "btn btn-primary", name, value }: { children: React.ReactNode; pendingLabel?: string; className?: string; name?: string; value?: string }) {
  const t = useT();
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} aria-busy={pending} name={name} value={value}>
      {pending ? (pendingLabel ?? t("Gemmer…")) : children}
    </button>
  );
}
