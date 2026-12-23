"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { deleteVenueAction, reviewVenueAction, submitVenueAction } from "@/app/actions/venues";
import { FormMessage } from "@/components/form-message";
import { useT } from "@/lib/i18n-react";
import { contactLine, placeLine } from "./place-line";
import type { Venue } from "./venue-map";

const VenueMap = dynamic(() => import("./venue-map").then((m) => m.VenueMap), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-court-soft" />,
});

const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "");

export function VenueExplorer({ venues, isAdmin, loggedIn }: { venues: Venue[]; isAdmin: boolean; loggedIn: boolean }) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [state, formAction, saving] = useActionState(submitVenueAction, null);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (state?.ok) {
      setAdding(false);
      setPin(null);
    }
  }, [state]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? venues.filter((v) => `${v.name} ${v.city ?? ""} ${v.address ?? ""}`.toLowerCase().includes(q)) : venues;
    return [...list].sort((a, b) => Number(b.pending) - Number(a.pending) || a.name.localeCompare(b.name, "da"));
  }, [venues, query]);

  const review = (id: string, approve: boolean) => start(async () => void (await reviewVenueAction(id, approve)));
  const remove = (id: string, name: string) => {
    if (confirm(t("Fjern {a} fra kortet?", { a: name }))) start(async () => void (await deleteVenueAction(id)));
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
      <aside className="panel flex max-h-[70dvh] min-h-[24rem] flex-col overflow-hidden lg:order-none">
        {adding ? (
          <form action={formAction} className="flex flex-1 flex-col gap-3 overflow-y-auto p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">{t("Tilføj et spillested")}</h2>
              <button type="button" className="link text-sm" onClick={() => { setAdding(false); setPin(null); }}>
                {t("Annullér")}
              </button>
            </div>
            <p className={`rounded-[10px] p-3 text-sm ${pin ? "bg-court-soft" : "bg-ball-soft font-medium"}`}>
              {pin ? t("Placering valgt. Klik igen på kortet for at flytte den.") : t("Klik på kortet, hvor der spilles.")}
            </p>
            <input type="hidden" name="lat" value={pin?.lat ?? ""} />
            <input type="hidden" name="lng" value={pin?.lng ?? ""} />
            <label className="label" htmlFor="v-name">{t("Klub eller hal")}</label>
            <input id="v-name" name="name" required minLength={2} maxLength={100} className="field" />
            <label className="label" htmlFor="v-city">{t("By")}</label>
            <input id="v-city" name="city" maxLength={80} className="field" />
            <label className="label" htmlFor="v-address">{t("Adresse (valgfrit)")}</label>
            <input id="v-address" name="address" maxLength={160} className="field" />
            <label className="label" htmlFor="v-web">{t("Hjemmeside eller Facebook-side")}</label>
            <input id="v-web" name="website" type="url" inputMode="url" placeholder="https://" maxLength={300} className="field" />
            <fieldset className="space-y-2">
              <legend className="label">{t("Kontaktperson (valgfrit)")}</legend>
              <input name="contactName" aria-label={t("Navn")} placeholder={t("Navn")} maxLength={80} className="field" />
              <input name="contactPhone" type="tel" aria-label={t("Telefon")} placeholder={t("Telefon")} maxLength={30} className="field" />
              <input name="contactEmail" type="email" aria-label={t("E-mail")} placeholder={t("E-mail")} maxLength={120} className="field" />
              <p className="hint">{t("Vises for medlemmer, der er logget ind. Spørg personen først.")}</p>
            </fieldset>
            <label className="label" htmlFor="v-desc">{t("Om stedet (valgfrit)")}</label>
            <textarea id="v-desc" name="description" rows={3} maxLength={600} className="field" placeholder={t("Fx spilletider, antal baner, om nye er velkomne")} />
            <button className="btn btn-primary mt-1" disabled={!pin || saving}>
              {saving ? t("Gemmer…") : isAdmin ? t("Tilføj til kortet") : t("Send forslag")}
            </button>
            {!isAdmin && <p className="hint">{t("En administrator godkender forslaget, før det vises for alle.")}</p>}
            <FormMessage state={state} />
          </form>
        ) : (
          <>
            <div className="space-y-3 border-b border-line p-4">
              <label htmlFor="v-search" className="sr-only">{t("Søg efter klub eller by")}</label>
              <input id="v-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("Søg efter klub eller by")} className="field" />
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted">{t("{a} steder", { a: shown.length })}</span>
                {loggedIn ? (
                  <button type="button" className="btn btn-secondary" onClick={() => setAdding(true)}>
                    {t("Tilføj et spillested")}
                  </button>
                ) : (
                  <Link href="/login?next=/spillesteder" className="btn btn-secondary">{t("Log ind for at tilføje")}</Link>
                )}
              </div>
              {state?.ok && <FormMessage state={state} />}
            </div>
            <ul className="flex-1 divide-y divide-line overflow-y-auto">
              {shown.map((v) => (
                <li key={v.id} className={selected === v.id ? "bg-court-soft" : ""}>
                  <div className="px-4 py-3">
                    <button type="button" className="block w-full text-left" onClick={() => setSelected(v.id)}>
                      <span className="font-semibold">{v.name}</span>
                      {v.pending && <span className="ml-2 rounded-full bg-wait-soft px-2 py-0.5 text-xs font-semibold text-wait">{t("Afventer godkendelse")}</span>}
                      {placeLine(v) && <span className="block text-sm text-muted">{placeLine(v)}</span>}
                      {contactLine(v) && <span className="block text-sm text-muted">{t("Kontakt:")} {contactLine(v)}</span>}
                    </button>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      {v.website && <a href={v.website} target="_blank" rel="noopener noreferrer" className="link">{host(v.website)}</a>}
                      {isAdmin && v.pending && (
                        <>
                          <button type="button" className="link" disabled={pending} onClick={() => review(v.id, true)}>{t("Godkend")}</button>
                          <button type="button" className="link" disabled={pending} onClick={() => review(v.id, false)}>{t("Afvis")}</button>
                        </>
                      )}
                      {isAdmin && !v.pending && (
                        <button type="button" className="link text-muted" disabled={pending} onClick={() => remove(v.id, v.name)}>{t("Fjern")}</button>
                      )}
                    </div>
                  </div>
                </li>
              ))}
              {!shown.length && <li className="p-4 text-sm text-muted">{t("Ingen steder matcher søgningen.")}</li>}
            </ul>
          </>
        )}
      </aside>
      <div className="panel relative h-[70dvh] min-h-[24rem] overflow-hidden">
        <VenueMap venues={shown} selected={selected} onSelect={setSelected} picking={adding} pin={pin} onPick={setPin} />
      </div>
    </div>
  );
}
