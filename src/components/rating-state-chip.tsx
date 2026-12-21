import { useT } from "@/lib/i18n-react";
import { formatRating } from "@/lib/format";
import type { RatingState } from "@/server/eligibility";
import { Chip } from "./status-chip";

export function RatingStateChip({ state }: { state: RatingState }) {
  const t = useT();
  switch (state.kind) {
    case "VERIFIED":
      return <Chip tone={state.warning ? "wait" : "go"}><span className="num">{formatRating(state.rating)}</span></Chip>;
    case "STALE":
      return <Chip tone="alert">{t("Forældet")}{state.rating !== null ? ` (${formatRating(state.rating)})` : ""}</Chip>;
    case "NOT_LINKED":
      return <Chip>{t("Ikke koblet")}</Chip>;
    case "REVOKED":
      return <Chip tone="alert">{t("Tilbagekaldt")}</Chip>;
    case "RESTRICTED":
      return <Chip tone="alert">{t("Begrænset af DUPR")}</Chip>;
    case "NO_RATING":
      return <Chip tone="lock">{t("Ingen rating")}</Chip>;
    case "INTEGRATION_UNAVAILABLE":
      return <Chip tone="lock">{t("Ikke verificerbar")}</Chip>;
  }
}
