"use client";
import { useT } from "@/lib/i18n-react";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { calendarUrlAction, deleteAccountAction, removeAvatarAction, removeChildAction, rotateCalendarAction, saveChildAction, unlinkDuprAction, updateProfileAction, uploadAvatarAction } from "@/app/actions/member";
import { Avatar } from "@/components/avatar";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { ActionResult } from "@/lib/errors";

export function ProfileForm({ name, emailNotifications }: { name: string; emailNotifications: boolean }) {
  const t = useT();
  const [state, action] = useActionState(updateProfileAction, null);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="name" className="label">{t("Visningsnavn")}</label>
        <input id="name" name="name" defaultValue={name} required minLength={2} maxLength={60} autoComplete="name" className="field" />
        <p className="hint">{t("Vises for trænere og administratorer.")}</p>
      </div>
      <label className="flex items-start gap-3">
        <input type="checkbox" name="emailNotifications" defaultChecked={emailNotifications} className="mt-1 h-5 w-5 accent-[#1f5c4a]" />
        <span>
          <span className="font-medium">{t("Send mig e-mails")}</span>
          <span className="block text-sm text-muted">{t("Om bookinger, ledige pladser på ventelisten og ændringer i din rating.")}</span>
        </span>
      </label>
      <div className="flex items-center gap-4">
        <SubmitButton>{t("Gem profil")}</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function AvatarForm({ name, avatarKey }: { name: string; avatarKey: string | null }) {
  const t = useT();
  const [state, action] = useActionState(uploadAvatarAction, null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removeState, setRemoveState] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" width={88} height={88} className="h-[88px] w-[88px] rounded-full object-cover" />
      ) : (
        <Avatar name={name} avatarKey={avatarKey} size={88} />
      )}
      <form action={action} className="flex-1 space-y-2">
        <label htmlFor="avatar" className="label">{t("Profilbillede")}</label>
        <input
          ref={input}
          id="avatar"
          name="avatar"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="block w-full text-sm file:mr-3 file:min-h-[40px] file:rounded-[10px] file:border file:border-line file:bg-surface file:px-3 file:font-semibold"
          onChange={(e) => {
            const f = e.target.files?.[0];
            setPreview(f ? URL.createObjectURL(f) : null);
          }}
        />
        <p className="hint">{t("JPG, PNG eller WebP, højst 5 MB. Billedet beskæres til et kvadrat, og metadata som GPS-position fjernes.")}</p>
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton pendingLabel={t("Uploader…")}>{t("Upload billede")}</SubmitButton>
          {avatarKey && (
            <button type="button" className="btn btn-ghost" disabled={pending} onClick={() => start(async () => setRemoveState(await removeAvatarAction()))}>
              {t("Fjern billede")}
            </button>
          )}
        </div>
        <FormMessage state={state ?? removeState} />
      </form>
    </div>
  );
}

export function UnlinkButton() {
  const t = useT();
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const [state, setState] = useState<ActionResult | null>(null);
  return confirm ? (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm">{t("Uden DUPR kan du ikke booke rating-begrænsede træninger.")}</span>
      <button className="btn btn-danger" disabled={pending} onClick={() => start(async () => setState(await unlinkDuprAction()))}>
        {t("Kobl fra")}
      </button>
      <button className="btn btn-ghost" onClick={() => setConfirm(false)}>{t("Fortryd")}</button>
      <FormMessage state={state} />
    </div>
  ) : (
    <button className="btn btn-ghost" onClick={() => setConfirm(true)}>{t("Kobl DUPR fra")}</button>
  );
}

export function DeleteAccountForm() {
  const t = useT();
  const [state, action] = useActionState(deleteAccountAction, null);
  return (
    <form action={action} className="space-y-3">
      <div>
        <label htmlFor="del-pw" className="label">{t("Din adgangskode")}</label>
        <input id="del-pw" name="password" type="password" required autoComplete="current-password" className="field max-w-sm" />
      </div>
      <div>
        <label htmlFor="del-confirm" className="label">{t("Skriv SLET for at bekræfte")}</label>
        <input id="del-confirm" name="confirm" required autoComplete="off" className="field max-w-sm" />
      </div>
      <SubmitButton className="btn btn-danger" pendingLabel={t("Sletter…")}>{t("Slet min konto permanent")}</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

export function CalendarPanel() {
  const t = useT();
  const [pending, start] = useTransition();
  const [url, setUrl] = useState<string | null>(null);
  const [state, setState] = useState<ActionResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const run = (fn: () => Promise<ActionResult<string>>) =>
    start(async () => {
      const r = await fn();
      setState(r.ok ? null : r);
      if (r.ok && r.data) setUrl(r.data);
      setCopied(false);
      setConfirmRotate(false);
    });
  const webcal = url?.replace(/^https?:/, "webcal:");
  return (
    <div className="space-y-3">
      {!url ? (
        <button type="button" className="btn btn-secondary" disabled={pending} onClick={() => run(calendarUrlAction)}>
          {t("Vis mit kalenderlink")}
        </button>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <input readOnly value={url} aria-label={t("Dit kalenderlink")} className="field min-w-0 flex-1 font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
            <button
              type="button"
              className="btn btn-secondary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setCopied(true);
                } catch {
                  setCopied(false);
                }
              }}
            >
              {copied ? t("Kopieret") : t("Kopiér")}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <a className="btn btn-primary" href={webcal}>{t("Abonnér (Apple / Outlook)")}</a>
            <a className="btn btn-secondary" href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal!)}`} target="_blank" rel="noreferrer">
              {t("Tilføj til Google Kalender")}
            </a>
          </div>
          <p className="hint">{t("Linket er personligt — del det ikke. Kalenderen opdaterer sig selv, når du booker eller afmelder (det kan tage op til et par timer i nogle kalender-apps).")}</p>
          {confirmRotate ? (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span>{t("Det gamle link holder op med at virke. Fortsæt?")}</span>
              <button type="button" className="btn btn-ghost text-alert" disabled={pending} onClick={() => run(rotateCalendarAction)}>{t("Ja, lav nyt link")}</button>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmRotate(false)}>{t("Annullér")}</button>
            </div>
          ) : (
            <button type="button" className="link text-sm" onClick={() => setConfirmRotate(true)}>{t("Lav et nyt link")}</button>
          )}
        </>
      )}
      <FormMessage state={state} />
    </div>
  );
}

export function ChildForm({ child, minYear, maxYear }: { child?: { id: string; name: string; birthYear: number }; minYear: number; maxYear: number }) {
  const t = useT();
  const [state, action] = useActionState(saveChildAction, null);
  const [pending, start] = useTransition();
  const [rm, setRm] = useState<ActionResult | null>(null);
  const [confirm, setConfirm] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const k = child?.id ?? "new";
  useEffect(() => {
    if (state?.ok && !child) formRef.current?.reset();
  }, [state, child]);
  return (
    <form ref={formRef} action={action} className="grid gap-3 sm:grid-cols-[1.6fr_0.8fr_auto] sm:items-end">
      {child && <input type="hidden" name="id" value={child.id} />}
      <div>
        <label htmlFor={`cn-${k}`} className="label">{t("Barnets navn")}</label>
        <input id={`cn-${k}`} name="name" defaultValue={child?.name} required minLength={2} maxLength={60} className="field" autoComplete="off" />
      </div>
      <div>
        <label htmlFor={`cy-${k}`} className="label">{t("Fødselsår")}</label>
        <input id={`cy-${k}`} name="birthYear" type="number" inputMode="numeric" min={minYear} max={maxYear} defaultValue={child?.birthYear} required className="field" />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <SubmitButton className={child ? "btn btn-secondary" : "btn btn-primary"}>{child ? t("Gem") : t("Tilføj barn")}</SubmitButton>
        {child &&
          (confirm ? (
            <>
              <button type="button" className="btn btn-danger" disabled={pending} onClick={() => start(async () => setRm(await removeChildAction(child.id)))}>
                {t("Ja, fjern")}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirm(false)}>{t("Fortryd")}</button>
            </>
          ) : (
            <button type="button" className="btn btn-ghost text-alert" onClick={() => setConfirm(true)}>{t("Fjern")}</button>
          ))}
      </div>
      {confirm && <p className="text-sm text-muted sm:col-span-3">{child?.name}{t("s kommende tilmeldinger afmeldes, og pladserne gives videre.")}</p>}
      <div className="sm:col-span-3"><FormMessage state={state ?? rm} /></div>
    </form>
  );
}
