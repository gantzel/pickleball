/** The club's pickleball mark (lime perforations), on a dark green disc so it reads on any background. */
export function Ball({ size = 26, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="-196 -196 392 392" aria-hidden="true" className={className}>
      <circle r="196" fill="#15433a" />
      <g fill="#d4ef3f">
        <circle cx="0" cy="-75" r="34" /><circle cx="-75" cy="0" r="34" /><circle cx="75" cy="0" r="34" /><circle cx="0" cy="75" r="34" /><ellipse cx="-70" cy="-138" rx="30" ry="21" transform="rotate(-26.9 -70 -138)" /><ellipse cx="70" cy="-138" rx="30" ry="21" transform="rotate(26.9 70 -138)" /><ellipse cx="-135" cy="-78" rx="30" ry="21" transform="rotate(-60.0 -135 -78)" /><ellipse cx="135" cy="-78" rx="30" ry="21" transform="rotate(60.0 135 -78)" /><ellipse cx="-135" cy="78" rx="30" ry="21" transform="rotate(240.0 -135 78)" /><ellipse cx="135" cy="78" rx="30" ry="21" transform="rotate(120.0 135 78)" /><ellipse cx="-70" cy="138" rx="30" ry="21" transform="rotate(206.9 -70 138)" /><ellipse cx="70" cy="138" rx="30" ry="21" transform="rotate(153.1 70 138)" /><ellipse cx="0" cy="-171" rx="27" ry="8" transform="rotate(0.0 0 -171)" /><ellipse cx="-171" cy="0" rx="27" ry="8" transform="rotate(270.0 -171 0)" /><ellipse cx="171" cy="0" rx="27" ry="8" transform="rotate(90.0 171 0)" /><ellipse cx="0" cy="171" rx="27" ry="8" transform="rotate(180.0 0 171)" />
      </g>
    </svg>
  );
}

/** Wordmark: a pickleball (perforated ball) beside the club name. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <Ball />
      <span className="font-[family-name:var(--font-display)] text-[1.05rem] font-bold leading-none tracking-tight">
        Copenhagen Pickleball Collective
      </span>
    </span>
  );
}
