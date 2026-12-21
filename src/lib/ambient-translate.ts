import { ambientLocale } from "./ambient-locale";
import { translate } from "./i18n";

export const at = (da: string, vars?: Record<string, string | number>) => translate(ambientLocale(), da, vars);
