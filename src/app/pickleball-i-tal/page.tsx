import type { Metadata } from "next";
import { getT } from "@/lib/i18n-react";
import { formatNumber } from "@/lib/format";

/** Members of Danish pickleball clubs by age group (association membership figures, 2024 and 2025). */
const GROUPS = [
  { age: "0–12", a: 29, b: 52 },
  { age: "13–18", a: 109, b: 73 },
  { age: "19–24", a: 84, b: 68 },
  { age: "25–39", a: 177, b: 391 },
  { age: "40–59", a: 507, b: 890 },
  { age: "60–69", a: 271, b: 458 },
  { age: "70+", a: 216, b: 345 },
];
const TOTAL_A = 1393;
const TOTAL_B = 2277;
const SHADES = ["#d7e54b", "#b9cf5a", "#8fb66a", "#5f9a6f", "#3c7d64", "#1f5c4a", "#15433a"];

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Pickleball i tal"), robots: { index: false } };
}

const pct = (from: number, to: number) => Math.round(((to - from) / from) * 100);

export default async function StatsPage() {
  const t = await getT();
  const growth = pct(TOTAL_A, TOTAL_B);
  const max = Math.max(...GROUPS.map((g) => Math.max(g.a, g.b)));
  const over40 = GROUPS.slice(4).reduce((s, g) => s + g.b, 0);
  const fastest = GROUPS.reduce((m, g) => (pct(g.a, g.b) > pct(m.a, m.b) ? g : m));
  const biggest = GROUPS.reduce((m, g) => (g.b > m.b ? g : m));

  return (
    <div className="space-y-10 pb-6">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-court-deep px-6 py-10 text-[#f3f1e6] sm:px-12 sm:py-14">
        <svg aria-hidden className="pointer-events-none absolute -right-20 -top-10 h-[130%] opacity-[0.12]" viewBox="0 0 200 440" fill="none" stroke="#f3f1e6" strokeWidth="2">
          <rect x="10" y="10" width="180" height="420" />
          <line x1="10" y1="220" x2="190" y2="220" />
          <line x1="10" y1="150" x2="190" y2="150" />
          <line x1="10" y1="290" x2="190" y2="290" />
          <line x1="100" y1="10" x2="100" y2="150" />
          <line x1="100" y1="290" x2="100" y2="430" />
        </svg>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-ball">{t("Pickleball i tal")}</p>
        <h1 className="mt-3 max-w-2xl text-3xl font-semibold leading-tight sm:text-4xl">
          {t("Danmark har fået pickleball-feber")}
        </h1>
        <div className="mt-10 flex flex-wrap items-end gap-x-12 gap-y-6">
          <div>
            <div className="font-['Anton'] text-[clamp(4.5rem,13vw,9rem)] leading-[0.85]">{formatNumber(TOTAL_B)}</div>
            <p className="mt-3 text-[#f3f1e6]/75">{t("medlemmer i danske klubber i 2025")}</p>
          </div>
          <div>
            <div className="font-['Anton'] text-[clamp(3rem,8vw,5.5rem)] leading-[0.85] text-ball">+{growth}%</div>
            <p className="mt-3 text-[#f3f1e6]/75">{t("på ét år, fra {a} i 2024", { a: formatNumber(TOTAL_A) })}</p>
          </div>
        </div>

        {/* Total bars */}
        <div className="mt-10 space-y-3">
          {[
            { y: "2024", n: TOTAL_A, cls: "bg-[#f3f1e6]/25" },
            { y: "2025", n: TOTAL_B, cls: "bg-ball" },
          ].map((r) => (
            <div key={r.y} className="flex items-center gap-4">
              <span className="w-10 text-sm text-[#f3f1e6]/70">{r.y}</span>
              <div className="h-4 flex-1">
                <div className={`h-full rounded-full ${r.cls}`} style={{ width: `${(r.n / TOTAL_B) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Key facts */}
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          { big: `+${formatNumber(TOTAL_B - TOTAL_A)}`, text: t("nye medlemmer på et år") },
          { big: `${Math.round((over40 / TOTAL_B) * 100)}%`, text: t("af spillerne er over 40 år") },
          { big: `+${pct(fastest.a, fastest.b)}%`, text: t("vækst blandt de {a}-årige, den hurtigst voksende gruppe", { a: fastest.age }) },
        ].map((c) => (
          <div key={c.text} className="rounded-2xl border border-line bg-surface p-6">
            <div className="font-['Anton'] text-5xl leading-none text-court">{c.big}</div>
            <p className="mt-3 text-muted">{c.text}</p>
          </div>
        ))}
      </section>

      {/* Age groups */}
      <section className="rounded-3xl border border-line bg-surface p-6 sm:p-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold">{t("Hvem spiller?")}</h2>
            <p className="mt-1 text-muted">{t("Medlemmer fordelt på alder, 2024 og 2025")}</p>
          </div>
          <div className="flex gap-5 text-sm text-muted">
            <span className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-court-soft ring-1 ring-line" />2024</span>
            <span className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-court" />2025</span>
          </div>
        </div>

        <div className="mt-8 space-y-5">
          {GROUPS.map((g) => {
            const p = pct(g.a, g.b);
            return (
              <div key={g.age} className="grid grid-cols-[4rem_1fr_4.5rem] items-center gap-4">
                <span className="font-semibold">{g.age}</span>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <div className="h-3 rounded-full bg-court-soft" style={{ width: `${(g.a / max) * 100}%` }} />
                    <span className="text-xs text-muted">{formatNumber(g.a)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-5 rounded-full bg-court" style={{ width: `${(g.b / max) * 100}%` }} />
                    <span className="text-sm font-semibold">{formatNumber(g.b)}</span>
                  </div>
                </div>
                <span className={`justify-self-end rounded-full px-2.5 py-1 text-xs font-semibold ${p >= 0 ? "bg-ball-soft text-court-deep" : "bg-alert-soft text-alert"}`}>
                  {p >= 0 ? "+" : "−"}{Math.abs(p)}%
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Share of 2025 */}
      <section className="rounded-3xl bg-court-soft p-6 sm:p-10">
        <h2 className="text-2xl font-semibold">{t("Sådan fordeler de {a} spillere sig", { a: formatNumber(TOTAL_B) })}</h2>
        <p className="mt-1 text-muted">
          {t("De {a}-årige er den største gruppe med {b} spillere.", { a: biggest.age, b: formatNumber(biggest.b) })}
        </p>
        <div className="mt-8 flex h-14 overflow-hidden rounded-2xl">
          {GROUPS.map((g, i) => (
            <div key={g.age} title={`${g.age}: ${g.b}`} style={{ width: `${(g.b / TOTAL_B) * 100}%`, background: SHADES[i] }} />
          ))}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4 lg:grid-cols-7">
          {GROUPS.map((g, i) => (
            <div key={g.age} className="flex items-start gap-2">
              <i className="mt-1 h-3 w-3 shrink-0 rounded-sm" style={{ background: SHADES[i] }} />
              <div>
                <div className="text-sm font-semibold">{g.age}</div>
                <div className="text-sm text-muted">{Math.round((g.b / TOTAL_B) * 100)}%</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <p className="text-xs text-muted">
        {t("Kilde: Historiske medlemstal for pickleball i danske foreninger, hele landet. Aldersgruppen 0–12 år er lagt sammen, fordi tallene er meget små.")}
      </p>
    </div>
  );
}
