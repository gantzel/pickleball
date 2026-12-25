"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useActionState, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { checkVenueLinksAction, markLinkOkAction, deleteVenueAction, fetchVenuePreviewsAction, handleRemovalRequestAction, requestVenueRemovalAction, reviewVenueAction, setVenueImageAction, submitVenueAction } from "@/app/actions/venues";
import { FormMessage } from "@/components/form-message";
import { formatNumber } from "@/lib/format";
import { useT } from "@/lib/i18n-react";
import { TOTAL_A, TOTAL_B, pct } from "@/lib/pickleball-stats";
import { placeLine } from "./place-line";
import { Sheet, useIsPhone } from "./sheet";
import type { Venue } from "./venue-map";

const VenueMap = dynamic(() => import("./venue-map").then((m) => m.VenueMap), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-court-soft" />,
});

export type RemovalRequest = { id: string; venueId: string; venueName: string; name: string; email: string; reason: string | null; createdAt: string };

const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "");

export function VenueExplorer({
  venues,
  isAdmin,
  loggedIn,
  uncheckedSites,
  removals,
  title,
  intro,
}: {
  venues: Venue[];
  isAdmin: boolean;
  loggedIn: boolean;
  uncheckedSites: number;
  removals: RemovalRequest[];
  title: string;
  intro: string;
}) {
  const t = useT();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [onlyPending, setOnlyPending] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [state, formAction, saving] = useActionState(submitVenueAction, null);
  const [removing, setRemoving] = useState(false);
  const [showRemovals, setShowRemovals] = useState(false);
  const [links, setLinks] = useState<{ checked: number; problems: { id: string; name: string; website: string; problem: string; certain: boolean }[] } | null>(null);
  const [checking, startCheck] = useTransition();
  const [rmState, rmAction, rmSaving] = useActionState(requestVenueRemovalAction, null);
  const [busy, start] = useTransition();
  const [note, setNote] = useState<string | null>(null);
  const searchBox = useRef<HTMLDivElement>(null);
  const phone = useIsPhone();
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (state?.ok) {
      setAdding(false);
      setPin(null);
      setNote(state.message ? t(state.message) : null);
    }
  }, [state, t]);

  useEffect(() => {
    if (rmState?.ok) {
      setRemoving(false);
      setSelected(null);
      setNote(rmState.message ? t(rmState.message) : null);
    }
  }, [rmState, t]);

  useEffect(() => {
    const close = (e: MouseEvent) => searchBox.current && !searchBox.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const pendingCount = venues.filter((v) => v.pending).length;
  const onMap = useMemo(() => (onlyPending ? venues.filter((v) => v.pending) : venues), [venues, onlyPending]);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return venues.filter((v) => `${v.name} ${v.city ?? ""} ${v.address ?? ""}`.toLowerCase().includes(q)).slice(0, 8);
  }, [venues, query]);
  const current = venues.find((v) => v.id === selected) ?? null;
  const approvedSorted = useMemo(() => venues.filter((v) => !v.pending).sort((a, b) => a.name.localeCompare(b.name, "da")), [venues]);

  const run = (fn: () => Promise<{ ok: boolean; message?: string }>, after?: () => void) =>
    start(async () => {
      const r = await fn();
      setNote(r.message ? t(r.message) : null);
      if (r.ok) after?.();
    });

  const placeCard = current ? (
    <>
            {current.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={current.image} alt="" className="aspect-[16/9] w-full object-cover" />
            ) : current.preview && current.previewIsLogo ? (
              <div className="flex h-28 items-center justify-center border-b border-line bg-white p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={current.preview} alt="" loading="lazy" referrerPolicy="no-referrer" className="max-h-full max-w-[60%] object-contain" onError={(e) => ((e.currentTarget.parentElement as HTMLElement).style.display = "none")} />
              </div>
            ) : current.preview ? (
              <figure className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={current.preview}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="aspect-[16/9] w-full bg-paper object-cover"
                  onError={(e) => ((e.currentTarget.parentElement as HTMLElement).style.display = "none")}
                />
                {(current.previewCredit || current.website) && (
                  <figcaption className="absolute bottom-1.5 right-2 max-w-[90%] truncate rounded bg-black/55 px-1.5 py-0.5 text-[0.7rem] text-white">
                    {current.previewCredit ? t("Foto: {a}", { a: current.previewCredit }) : t("Billede: {a}", { a: host(current.website!) })}
                  </figcaption>
                )}
              </figure>
            ) : null}
            <div className="flex flex-col gap-2 p-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-[family-name:var(--font-display)] text-xl font-bold leading-snug">{current.name}</h2>
                <button type="button" aria-label={t("Luk")} className="-mr-1 -mt-1 rounded-full p-1 text-muted hover:bg-paper" onClick={() => setSelected(null)}>
                  <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                </button>
              </div>
              {current.pending && <span className="inline-block rounded-full bg-wait-soft px-2 py-0.5 text-xs font-semibold text-wait">{t("Afventer godkendelse")}</span>}
              {placeLine(current) && <p className="text-sm text-muted">{placeLine(current)}</p>}
              {current.description && <p className="text-[0.95rem]">{current.description}</p>}
              {(current.contactName || current.contactPhone || current.contactEmail) && (
                <div className="rounded-[10px] bg-paper p-3 text-sm">
                  <p className="font-semibold">{t("Kontakt")}</p>
                  {current.contactName && <p>{current.contactName}</p>}
                  {current.contactPhone && <p><a className="link" href={`tel:${current.contactPhone.replace(/\s/g, "")}`}>{current.contactPhone}</a></p>}
                  {current.contactEmail && <p><a className="link" href={`mailto:${current.contactEmail}`}>{current.contactEmail}</a></p>}
                </div>
              )}
              {!loggedIn && current.hasContact && <p className="text-xs text-muted">{t("Log ind for at se kontaktpersoner.")}</p>}
              {current.website && (
                <a href={current.website} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm self-start">{t("Besøg {a}", { a: host(current.website) })}</a>
              )}
              {isAdmin && (
                <div className="space-y-2 border-t border-line pt-3">
                  {current.pending ? (
                    <div className="flex gap-2">
                      <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => run(() => reviewVenueAction(current.id, true))}>{t("Godkend")}</button>
                      <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => run(() => reviewVenueAction(current.id, false), () => setSelected(null))}>{t("Afvis")}</button>
                    </div>
                  ) : null}
                  <form
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm"
                    onSubmit={(e) => e.preventDefault()}
                  >
                    <label className="link cursor-pointer">
                      {current.image ? t("Skift billede") : t("Tilføj billede")}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const fd = new FormData();
                          fd.set("id", current.id);
                          fd.set("image", f);
                          run(() => setVenueImageAction(fd));
                        }}
                      />
                    </label>
                    {current.image && (
                      <button type="button" className="link" disabled={busy} onClick={() => { const fd = new FormData(); fd.set("id", current.id); fd.set("remove", "1"); run(() => setVenueImageAction(fd)); }}>{t("Fjern billede")}</button>
                    )}
                    <button type="button" className="link text-alert" disabled={busy} onClick={() => confirm(t("Fjern {a} fra kortet?", { a: current.name })) && run(() => deleteVenueAction(current.id), () => setSelected(null))}>{t("Fjern fra kortet")}</button>
                  </form>
                </div>
              )}
            </div>
    </>
  ) : null;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-xl">
          <h1 className="font-[family-name:var(--font-display)] text-[2.1rem] font-bold leading-tight sm:text-[2.5rem]">{title}</h1>
          <p className="mt-1 text-muted">
            {intro}{" "}
            <button type="button" className="link" onClick={() => { setRemoving(true); setAdding(false); setShowRemovals(false); }}>{t("Skal et sted fjernes?")}</button>
          </p>
          <Link
            href="/pickleball-i-tal"
            className="group mt-3 inline-flex items-center gap-2.5 rounded-full bg-court-deep py-1.5 pl-1.5 pr-4 text-sm text-[#f3f1e6] transition hover:bg-court"
          >
            <span className="rounded-full bg-ball px-2.5 py-0.5 font-semibold text-court-deep">+{pct(TOTAL_A, TOTAL_B)}%</span>
            <span>{t("{a} spillere i Danmark", { a: formatNumber(TOTAL_B) })}</span>
            <span className="font-semibold text-ball">
              {t("Se tallene")} <span aria-hidden className="inline-block transition group-hover:translate-x-0.5">→</span>
            </span>
          </Link>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div ref={searchBox} className="relative flex-1 sm:w-72 sm:flex-none">
            <label htmlFor="v-search" className="sr-only">{t("Søg efter klub eller by")}</label>
            <input
              id="v-search"
              type="search"
              autoComplete="off"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
              onFocus={() => setOpen(true)}
              placeholder={t("Søg efter klub eller by")}
              className="field"
            />
            {open && matches.length > 0 && (
              <ul className="absolute inset-x-0 top-full z-[1000] mt-1 max-h-80 overflow-y-auto rounded-[12px] border border-line bg-white py-1 shadow-lg">
                {matches.map((v) => (
                  <li key={v.id}>
                    <button
                      type="button"
                      className="block w-full px-4 py-2 text-left hover:bg-court-soft"
                      onClick={() => { setSelected(v.id); setOpen(false); setQuery(v.name); }}
                    >
                      <span className="font-medium">{v.name}</span>
                      {placeLine(v) && <span className="block text-sm text-muted">{placeLine(v)}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {open && query.trim() && matches.length === 0 && (
              <p className="absolute inset-x-0 top-full z-[1000] mt-1 rounded-[12px] border border-line bg-white px-4 py-3 text-sm text-muted shadow-lg">{t("Ingen steder matcher søgningen.")}</p>
            )}
          </div>
          {isAdmin && uncheckedSites > 0 && (
            <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => run(() => fetchVenuePreviewsAction())}>
              {busy ? t("Henter…") : t("Hent billeder fra hjemmesider ({a})", { a: uncheckedSites })}
            </button>
          )}
          {isAdmin && (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={checking}
              onClick={() =>
                startCheck(async () => {
                  const r = await checkVenueLinksAction();
                  if (r.ok && r.data) { setLinks(r.data); setSelected(null); setAdding(false); setRemoving(false); setShowRemovals(false); }
                  else setNote(r.message ? t(r.message) : null);
                })
              }
            >
              {checking ? t("Tjekker links…") : t("Tjek links")}
            </button>
          )}
          {isAdmin && pendingCount > 0 && (
            <button type="button" aria-pressed={onlyPending} onClick={() => setOnlyPending((x) => !x)} className={`btn ${onlyPending ? "btn-primary" : "btn-secondary"}`}>
              {t("Forslag ({a})", { a: pendingCount })}
            </button>
          )}
          {isAdmin && removals.length > 0 && (
            <button type="button" aria-pressed={showRemovals} onClick={() => { setShowRemovals((x) => !x); setSelected(null); setAdding(false); }} className={`btn ${showRemovals ? "btn-primary" : "btn-secondary"}`}>
              {t("Fjernelser ({a})", { a: removals.length })}
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={() => { setAdding(true); setSelected(null); setShowRemovals(false); setRemoving(false); }}>{t("Tilføj et spillested")}</button>
        </div>
      </div>
      {note && <p role="status" className="mb-3 text-sm font-medium text-court">{note}</p>}

      {/* Full width of the screen, whatever the page container is. */}
      <div className="relative left-1/2 h-[calc(100dvh-19rem)] min-h-[26rem] w-screen -translate-x-1/2 overflow-hidden border-t border-line md:h-[calc(100dvh-13.5rem)]">
        <VenueMap venues={onMap} selected={selected} onSelect={(id) => { setSelected(id); setAdding(false); setRemoving(false); setShowRemovals(false); }} picking={adding} pin={pin} onPick={setPin} onBackground={() => { setSelected(null); setRemoving(false); }} onAnchor={setAnchor} />

        {current && phone && !adding && !removing && !showRemovals && (
          <Sheet key={current.id} label={current.name} onClose={() => setSelected(null)}>
            {placeCard}
          </Sheet>
        )}

        {removing && (
          <Sheet as="div" label={t("Bed om at få et sted fjernet")} onClose={() => setRemoving(false)}>
            <form action={rmAction} className="space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-[family-name:var(--font-display)] text-lg font-bold leading-snug">{t("Bed om at få et sted fjernet")}</h2>
                <button type="button" className="link shrink-0 text-sm" onClick={() => setRemoving(false)}>{t("Annullér")}</button>
              </div>
              <p className="text-sm text-muted">{t("Repræsenterer du et sted og vil have det fjernet fra kortet? Send en anmodning. Vi tjekker den og fjerner stedet, og du får en mail, når det er sket.")}</p>
              <div>
                <label className="label" htmlFor="rm-venue">{t("Hvilket sted?")}</label>
                <select id="rm-venue" name="venueId" required defaultValue={current && !current.pending ? current.id : ""} className="field">
                  <option value="" disabled>{t("Vælg et sted")}</option>
                  {approvedSorted.map((v) => (
                    <option key={v.id} value={v.id}>{v.name}{v.city ? ` (${v.city})` : ""}</option>
                  ))}
                </select>
              </div>
              <div className="absolute -left-[9999px]" aria-hidden="true">
                <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
              </div>
              <div>
                <label className="label" htmlFor="rm-name">{t("Dit navn")}</label>
                <input id="rm-name" name="name" required minLength={2} maxLength={80} autoComplete="name" className="field" />
              </div>
              <div>
                <label className="label" htmlFor="rm-email">{t("Din e-mail")}</label>
                <input id="rm-email" name="email" type="email" required maxLength={120} autoComplete="email" className="field" />
              </div>
              <div>
                <label className="label" htmlFor="rm-reason">{t("Hvorfor skal stedet fjernes? (valgfrit)")}</label>
                <textarea id="rm-reason" name="reason" rows={3} maxLength={600} className="field" placeholder={t("Fx: vi spiller ikke pickleball længere, eller jeg er formand i klubben")} />
              </div>
              <button className="btn btn-primary btn-sm" disabled={rmSaving}>{rmSaving ? t("Sender…") : t("Send anmodning")}</button>
              <FormMessage state={rmState} />
            </form>
          </Sheet>
        )}

        {isAdmin && links && !adding && !removing && !showRemovals && !current && (
          <Sheet as="div" label={t("Tjek af links")} onClose={() => setLinks(null)}>
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">{t("Tjek af links")}</h2>
                <button type="button" className="link text-sm" onClick={() => setLinks(null)}>{t("Luk")}</button>
              </div>
              <p className="text-sm text-muted">
                {links.problems.length === 0
                  ? t("Alle {a} links virker.", { a: links.checked })
                  : t("{a} links tjekket. {b} ser ud til at have problemer.", { a: links.checked, b: links.problems.length })}
              </p>
              <ul className="space-y-2">
                {links.problems.map((p) => (
                  <li key={p.id} className="rounded-[12px] bg-paper p-3 text-sm">
                    <button type="button" className="link font-semibold" onClick={() => { setLinks(null); setSelected(p.id); }}>{p.name}</button>
                    <p className={p.certain ? "font-medium text-alert" : "text-wait"}>{t(p.problem)}</p>
                    <a href={p.website} target="_blank" rel="noopener noreferrer" className="link break-all text-xs text-muted">{p.website}</a>
                    <button
                      type="button"
                      className="link mt-1 block text-xs"
                      disabled={busy}
                      onClick={() => run(() => markLinkOkAction(p.id), () => setLinks((l) => (l ? { ...l, problems: l.problems.filter((x) => x.id !== p.id) } : l)))}
                    >
                      {t("Linket virker, vis ikke som fejl")}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </Sheet>
        )}

        {isAdmin && showRemovals && !adding && (
          <Sheet as="div" label={t("Anmodninger om fjernelse")} onClose={() => setShowRemovals(false)}>
            <div className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">{t("Anmodninger om fjernelse")}</h2>
                <button type="button" className="link text-sm" onClick={() => setShowRemovals(false)}>{t("Luk")}</button>
              </div>
              <p className="text-sm text-muted">{t("Tjek at det er en rigtig person, der repræsenterer stedet, fx ved at skrive til dem.")}</p>
              {removals.length === 0 && <p className="text-sm">{t("Ingen anmodninger lige nu.")}</p>}
              <ul className="space-y-3">
                {removals.map((r) => (
                  <li key={r.id} className="space-y-1.5 rounded-[12px] bg-paper p-3 text-sm">
                    <button type="button" className="link font-semibold" onClick={() => { setSelected(r.venueId); setShowRemovals(false); }}>{r.venueName}</button>
                    <p>{r.name} · <a className="link" href={`mailto:${r.email}`}>{r.email}</a></p>
                    {r.reason && <p className="text-muted">“{r.reason}”</p>}
                    <p className="text-xs text-muted">{new Date(r.createdAt).toLocaleDateString()}</p>
                    <div className="flex gap-2 pt-1">
                      <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => confirm(t("Fjern {a} fra kortet?", { a: r.venueName })) && run(() => handleRemovalRequestAction(r.id, true))}>{t("Fjern stedet")}</button>
                      <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => run(() => handleRemovalRequestAction(r.id, false))}>{t("Afvis")}</button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </Sheet>
        )}

        {adding && (
          <Sheet as="div" label={t("Tilføj et spillested")} onClose={() => { setAdding(false); setPin(null); }}>
          <form action={formAction} className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-[family-name:var(--font-display)] text-lg font-bold">{t("Tilføj et spillested")}</h2>
              <button type="button" className="link text-sm" onClick={() => { setAdding(false); setPin(null); }}>{t("Annullér")}</button>
            </div>
            <p className={`rounded-[10px] p-3 text-sm ${pin ? "bg-court-soft" : "bg-ball-soft font-medium"}`}>
              {pin ? t("Placering valgt. Klik igen på kortet for at flytte den.") : t("Klik på kortet, hvor der spilles.")}
            </p>
            <input type="hidden" name="lat" value={pin?.lat ?? ""} />
            <div className="absolute -left-[9999px]" aria-hidden="true">
              <label>Company<input name="company" tabIndex={-1} autoComplete="off" /></label>
            </div>
            <input type="hidden" name="lng" value={pin?.lng ?? ""} />
            <div>
              <label className="label" htmlFor="v-name">{t("Klub eller hal")}</label>
              <input id="v-name" name="name" required minLength={2} maxLength={100} className="field" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="label" htmlFor="v-city">{t("By")}</label>
                <input id="v-city" name="city" maxLength={80} className="field" />
              </div>
              <div>
                <label className="label" htmlFor="v-address">{t("Adresse (valgfrit)")}</label>
                <input id="v-address" name="address" maxLength={160} className="field" />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="v-web">{t("Hjemmeside eller Facebook-side")}</label>
              <input id="v-web" name="website" type="url" inputMode="url" placeholder="https://" maxLength={300} className="field" />
            </div>
            <div>
              <label className="label" htmlFor="v-desc">{t("Om stedet (valgfrit)")}</label>
              <textarea id="v-desc" name="description" rows={3} maxLength={600} className="field" placeholder={t("Fx spilletider, antal baner, om nye er velkomne")} />
            </div>
            <fieldset className="space-y-2">
              <legend className="label">{t("Kontaktperson (valgfrit)")}</legend>
              <input name="contactName" aria-label={t("Navn")} placeholder={t("Navn")} maxLength={80} className="field" />
              <input name="contactPhone" type="tel" aria-label={t("Telefon")} placeholder={t("Telefon")} maxLength={30} className="field" />
              <input name="contactEmail" type="email" aria-label={t("E-mail")} placeholder={t("E-mail")} maxLength={120} className="field" />
              <p className="hint">{t("Vises for medlemmer, der er logget ind. Spørg personen først.")}</p>
            </fieldset>
            <div>
              <label className="label" htmlFor="v-img">{t("Billede (valgfrit)")}</label>
              <input id="v-img" name="image" type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm" />
              <p className="hint">{t("JPG, PNG eller WebP, højst 5 MB. Brug kun billeder, I har ret til at bruge.")}</p>
            </div>
            <button className="btn btn-primary btn-sm" disabled={!pin || saving}>
              {saving ? t("Gemmer…") : isAdmin ? t("Tilføj til kortet") : t("Send forslag")}
            </button>
            {!isAdmin && <p className="hint">{t("En administrator godkender forslaget, før det vises for alle.")}</p>}
            <FormMessage state={state} />
          </form>
          </Sheet>
        )}
        {current && !phone && anchor && !adding && !removing && !showRemovals && (
          // Desktop: the card opens right above the dot, with a small arrow pointing at it.
          <article
            key={current.id}
            aria-label={current.name}
            className="pop-in absolute z-[500] w-[21rem] -translate-x-1/2 -translate-y-full"
            style={{ left: anchor.x, top: anchor.y - 18 }}
          >
            <div className="overflow-y-auto overscroll-contain rounded-[16px] bg-white shadow-[0_12px_40px_rgba(0,0,0,0.22)]" style={{ maxHeight: Math.max(220, anchor.y - 40) }}>
              {placeCard}
            </div>
            <span aria-hidden className="absolute left-1/2 top-full -mt-[7px] h-3.5 w-3.5 -translate-x-1/2 rotate-45 bg-white shadow-[3px_3px_6px_rgba(0,0,0,0.08)]" />
          </article>
        )}
      </div>
    </>
  );
}
