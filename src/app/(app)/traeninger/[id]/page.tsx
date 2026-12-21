import { getT, at } from "@/lib/i18n-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookingActions } from "@/components/booking-actions";
import { Chip, StatusChip } from "@/components/status-chip";
import { isDomainError } from "@/lib/errors";
import { formatBand, formatDate, formatDateTime, formatRating, formatTimeRange, pluralPlaces, ruleRangeLabel } from "@/lib/format";
import { requireUser, toActor } from "@/server/current-user";
import type { Availability } from "@/server/eligibility";
import { getSessionForMember } from "@/server/sessions";
import { getSettings } from "@/server/settings";

/** For children, "verify DUPR" makes no sense: they can't book rating programmes. */
function childAvailability(a: Availability): Availability {
  return a.code === "VERIFY_NEEDED" || a.code === "DUPR_NEEDED" || a.code === "PREMIUM_NEEDED" || a.code === "LOCKED_LOW" || a.code === "LOCKED_HIGH" ? { code: "NOT_FOR_CHILDREN" } : a;
}

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const t = await getT();
  const { id } = await params;
  const actor = toActor(await requireUser());
  let v;
  try {
    v = await getSessionForMember(actor, id);
  } catch (e) {
    if (isDomainError(e) && e.code === "NOT_FOUND") notFound();
    throw e;
  }
  const settings = await getSettings();
  const s = v.session;
  const a = v.availability;
  const fill = Math.min(100, (v.held / s.capacity) * 100);

  const explanation: Record<string, string> = {
    AVAILABLE: v.rule.kind === "RATING" ? at("Din verificerede rating opfylder kravet, og der er ledige pladser.") : at("Du kan tilmelde dig, og der er ledige pladser."),
    FULL_WAITLIST: at("Du opfylder kravet, men træningen er fuld. Skriv dig på ventelisten, så tilbyder vi dig en plads, hvis en bliver ledig."),
    LOCKED_LOW: a.code === "LOCKED_LOW" ? at(`Træningen kræver mindst ${formatRating(a.min)}. Din rating er ${formatRating(a.rating)}, så du mangler ${formatRating(a.min - a.rating)}.`) : "",
    LOCKED_HIGH: a.code === "LOCKED_HIGH" ? at(`Træningen er for ratings ${formatBand(a.min, a.max, a.exclusive)}. Din rating er ${formatRating(a.rating)}, så din adgang er flyttet til et højere niveau.`) : "",
    NOT_ON_ROSTER: at("Holdet har en fast deltagerliste efter alder og færdigheder. Kontakt træneren, hvis du (eller dit barn) skal på holdet."),
    DUPR_NEEDED: v.rule.premium
      ? at("Træningen kræver DUPR+, så du skal koble din DUPR-profil til for at tilmelde dig.")
      : at("Kampene registreres i DUPR, så du skal have koblet din DUPR-profil til for at tilmelde dig."),
    PREMIUM_NEEDED: at("Træningen er forbeholdt medlemmer med DUPR+ (DUPR's premium-abonnement). Opgraderer du hos DUPR, åbner den automatisk inden for et døgn."),
    VERIFY_NEEDED:
      a.code === "VERIFY_NEEDED" && a.reason === "RESTRICTED"
        ? at("DUPR har begrænset din konto, så du kan ikke booke ratede træninger lige nu. Kontakt DUPR's support for at få den åbnet.")
        : at("Du skal have en verificeret og opdateret DUPR-rating for at booke. Kobl eller synkronisér DUPR på din profil."),
    BOOKED: a.code === "BOOKED" && a.flagged ? at("Du er booket. Din rating ligger nu uden for træningens niveau; din plads er bevaret, og træneren er orienteret.") : at("Du er booket. Vi ses på banen!"),
    OFFERED: a.code === "OFFERED" ? at(`En plads er blevet ledig til dig. Accepter senest ${formatDateTime(a.expiresAt)}, ellers går den videre.`) : "",
    WAITLISTED: a.code === "WAITLISTED" ? at(`Du er nr. ${a.position} på ventelisten. Vi giver besked, hvis der bliver en plads til dig.`) : "",
    NOT_OPEN: a.code === "NOT_OPEN" ? at(`Bookingen åbner ${formatDateTime(a.opensAt)}.`) : "",
    CLOSED: at("Bookingen er lukket."),
    CANCELLED: s.cancelReason ? at(`Træningen er aflyst. Årsag: ${s.cancelReason}`) : at("Træningen er aflyst."),
    PAST: at("Træningen er afholdt."),
  };

  return (
    <article className="mx-auto max-w-3xl">
      <Link href="/traeninger" className="link text-sm">{t("Tilbage til træninger")}</Link>
      <header className="mt-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <StatusChip availability={a} />
          {s.isDemo && <Chip tone="alert">{t("TEST")}</Chip>}
          {v.levelName && (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-muted">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: v.levelColor ?? "#1f5c4a" }} />
              {v.levelName}
            </span>
          )}
        </div>
        <h1 className="text-[clamp(1.75rem,5vw,2.75rem)] font-bold">{s.title}</h1>
        {s.focus && <p className="mt-1 text-lg text-muted">{t("Fokus:")} {s.focus}</p>}
      </header>

      {v.children.length > 0 && a.code !== "CANCELLED" && a.code !== "PAST" && (
        <section className="panel mt-6 p-5 sm:p-6" aria-labelledby="kids-h">
          <h2 id="kids-h" className="text-lg font-bold">{t("Dine børn")}</h2>
          <ul className="mt-3 divide-y divide-line">
            {v.children.map((c) => (
              <li key={c.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{c.name}</span>
                  <StatusChip availability={childAvailability(c.availability)} />
                </span>
                <BookingActions sessionId={s.id} code={c.availability.code} childId={c.id} childName={c.name} compact />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Compact: explanation and places on the left, the action on the right (stacked on phones). */}
      <section className="panel mt-6 flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-5" aria-label={t("Booking")}>
        <div className="min-w-0 flex-1">
          <p className="max-w-[60ch]">{explanation[a.code]}</p>
          {a.code !== "CANCELLED" && a.code !== "PAST" && (
            <div className="mt-3 max-w-md">
              <div className="mb-1 flex justify-between gap-3 text-sm text-muted">
                <span>{v.remaining > 0 ? t(`${pluralPlaces(v.remaining)} ledige af ${s.capacity}`) : t(`Fuld (${s.capacity} pladser)`)}</span>
                {v.waitlistCount > 0 && <span>{v.waitlistCount} {t("på venteliste")}</span>}
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-court-soft" role="progressbar" aria-label={t("Pladser booket")} aria-valuemin={0} aria-valuemax={s.capacity} aria-valuenow={v.held}>
                <div className="h-full rounded-full bg-court" style={{ width: `${fill}%` }} />
              </div>
            </div>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-stretch gap-1.5 sm:items-end">
          <BookingActions sessionId={s.id} code={a.code} />
          {(a.code === "BOOKED" || a.code === "OFFERED" || a.code === "WAITLISTED") && (
            <a href={`/api/traeninger/${s.id}/kalender`} className="link text-center text-sm sm:text-right" download>
              {t("Tilføj til kalender")}
            </a>
          )}
        </div>
      </section>

      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="panel p-4">
          <dt className="text-sm text-muted">{t("Tidspunkt")}</dt>
          <dd className="font-semibold">{formatDate(s.startsAt)}</dd>
          <dd>{t("kl.")} {formatTimeRange(s.startsAt, s.endsAt)}</dd>
        </div>
        <div className="panel p-4">
          <dt className="text-sm text-muted">{t("Sted")}</dt>
          <dd className="font-semibold">{s.locationName}</dd>
          {s.address && <dd>{s.address}</dd>}
          {s.mapUrl && (
            <dd>
              <a href={s.mapUrl} className="link text-sm" target="_blank" rel="noopener noreferrer">{t("Åbn kort")}</a>
            </dd>
          )}
        </div>
        <div className="panel p-4">
          <dt className="text-sm text-muted">{v.rule.kind === "RATING" ? t(`Ratingkrav (${settings.ratingType === "DOUBLES" ? "double" : "single"})`) : t("Adgang")}</dt>
          <dd className="num text-lg font-semibold">{ruleRangeLabel(v.rule)}</dd>
        </div>
        <div className="panel p-4">
          <dt className="text-sm text-muted">{t("Booking")}</dt>
          <dd>{s.bookingOpensAt ? t(`Åbner ${formatDateTime(s.bookingOpensAt)}`) : t("Åben nu")}</dd>
          <dd>{t("Lukker")} {formatDateTime(s.bookingClosesAt ?? s.startsAt)}</dd>
          <dd className="text-sm text-muted">{t("Afmelding senest")} {settings.cancellationCutoffHours} {t("timer før start.")}</dd>
        </div>
      </dl>

      {s.description && (
        <section className="mt-6">
          <h2 className="mb-2 text-xl font-bold">{t("Om træningen")}</h2>
          <p className="max-w-[65ch] whitespace-pre-line">{t(s.description)}</p>
        </section>
      )}
    </article>
  );
}
