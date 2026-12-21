import { getT, at } from "@/lib/i18n-react";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/app-shell";
import { SessionCalendar, type CalendarItem } from "@/components/session-calendar";
import { SessionRow } from "@/components/session-row";
import { availabilityLabel } from "@/components/status-chip";
import { formatDate, formatTimeRange } from "@/lib/format";
import { requireUser, toActor } from "@/server/current-user";
import type { MemberSessionView } from "@/server/sessions";
import { listUpcomingForMember } from "@/server/sessions";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Træninger") };
}

// Filters look at the member and their children together ("Mine" includes a child's booking).
const anyone = (v: MemberSessionView, codes: string[]) =>
  codes.includes(v.availability.code) || v.children.some((c) => codes.includes(c.availability.code));
const BOOKABLE = ["AVAILABLE", "FULL_WAITLIST", "OFFERED"];
const MINE = ["BOOKED", "WAITLISTED", "OFFERED"];
const LOCKED = ["LOCKED_LOW", "LOCKED_HIGH", "VERIFY_NEEDED", "NOT_ON_ROSTER", "DUPR_NEEDED", "PREMIUM_NEEDED"];

const FILTERS = [
  { key: "alle", label: "Alle", test: () => true },
  { key: "kan-bookes", label: "Kan bookes", test: (v: MemberSessionView) => anyone(v, BOOKABLE) },
  { key: "mine", label: "Mine", test: (v: MemberSessionView) => anyone(v, MINE) },
  { key: "laast", label: "Låst", test: (v: MemberSessionView) => LOCKED.includes(v.availability.code) && !anyone(v, [...BOOKABLE, ...MINE]) },
] as const;

const dayKey = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Copenhagen", year: "numeric", month: "2-digit", day: "2-digit" });

export default async function SessionsPage({ searchParams }: { searchParams: Promise<{ vis?: string; visning?: string }> }) {
  const t = await getT();
  const { vis, visning } = await searchParams;
  const active = FILTERS.find((f) => f.key === vis) ?? FILTERS[0];
  // Calendar is the default view; the list has its own URL.
  const calendar = visning !== "liste";
  const href = (filter: string, view: boolean) => {
    const q = new URLSearchParams();
    if (filter !== "alle") q.set("vis", filter);
    if (!view) q.set("visning", "liste");
    const qs = q.toString();
    return qs ? `/traeninger?${qs}` : "/traeninger";
  };
  const all = await listUpcomingForMember(toActor(await requireUser()), new Date(), 400);
  const views = all.filter(active.test);

  const groups = new Map<string, MemberSessionView[]>();
  for (const v of views) {
    const k = dayKey.format(v.session.startsAt);
    groups.set(k, [...(groups.get(k) ?? []), v]);
  }

  const items: CalendarItem[] = views.map((v) => {
    // Show a child's booking in the calendar when the member has none of their own.
    const kid = !MINE.includes(v.availability.code) ? v.children.find((c) => MINE.includes(c.availability.code)) : undefined;
    const base = availabilityLabel(kid ? kid.availability : v.availability);
    const label = kid ? `${kid.name}: ${t(base.label).toLowerCase()}` : t(base.label);
    const tone = base.tone;
    return {
      id: v.session.id,
      title: v.session.title,
      day: dayKey.format(v.session.startsAt),
      time: formatTimeRange(v.session.startsAt, v.session.endsAt),
      location: v.session.locationName,
      levelName: v.levelName,
      levelColor: v.levelColor,
      status: label,
      tone,
      isDemo: v.session.isDemo,
    };
  });

  const viewToggle = (
    <div role="group" aria-label={t("Visning")} className="inline-flex self-start rounded-full border border-line bg-surface p-1">
      {[
        { label: at("Liste"), cal: false },
        { label: at("Kalender"), cal: true },
      ].map((o) => (
        <Link
          key={t(o.label)}
          href={href(active.key, o.cal)}
          aria-current={o.cal === calendar ? "page" : undefined}
          className="inline-flex min-h-[36px] items-center rounded-full px-4 text-sm font-semibold text-muted aria-[current=page]:bg-court aria-[current=page]:text-white"
        >
          {t(o.label)}
        </Link>
      ))}
    </div>
  );

  return (
    <>
      <PageHeader title={t("Træninger")} intro={t("Alle kommende træninger. Status viser, om du har adgang, og om der er plads.")} actions={viewToggle} />
      <nav aria-label={t("Filtrér træninger")} className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => {
          const n = all.filter(f.test).length;
          return (
            <Link
              key={f.key}
              href={href(f.key, calendar)}
              aria-current={f.key === active.key ? "page" : undefined}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-semibold aria-[current=page]:border-court aria-[current=page]:bg-court aria-[current=page]:text-white"
            >
              {t(f.label)}
              <span className="num opacity-70">{n}</span>
            </Link>
          );
        })}
      </nav>
      {calendar ? (
        <SessionCalendar items={items} today={dayKey.format(new Date())} />
      ) : views.length === 0 ? (
        <EmptyState title={t("Ingen træninger her")}>
          {active.key === "mine" ? t("Du har ingen kommende bookinger.") : active.key === "kan-bookes" ? t("Der er ingen åbne træninger for dig lige nu.") : t("Der er ikke lagt træninger ud endnu.")}
        </EmptyState>
      ) : (
        <div className="space-y-8">
          {[...groups.entries()].map(([k, list]) => (
            <section key={k} aria-labelledby={`d-${k}`}>
              <h2 id={`d-${k}`} className="mb-3 text-lg font-semibold">{formatDate(list[0].session.startsAt)}</h2>
              <ul className="space-y-3">
                {list.map((v) => (
                  <SessionRow key={v.session.id} v={v} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
