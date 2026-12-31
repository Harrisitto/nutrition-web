import { cardStyle } from "@src/components/styles";

export const sectionStyle = `${cardStyle} flex flex-col gap-4 p-5`;

export const sectionTitleStyle = "text-lg font-semibold text-text-title";

export const hintStyle = "text-xs text-text-muted";

export const inputStyle =
  "rounded-lg border border-nutrition-green/30 bg-white px-3 py-1.5 text-text-body focus:border-nutrition-green focus:outline-none focus:ring-2 focus:ring-nutrition-green/40 disabled:bg-white-green/50 disabled:text-text-muted aria-[invalid=true]:border-red-500";

export const linkButtonStyle =
  "inline-flex items-center gap-1 text-xs font-semibold text-nutrition-green underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nutrition-green/50";

export const secondaryButtonStyle =
  "inline-flex shrink-0 items-center gap-2 rounded-lg border border-nutrition-green/30 bg-white px-4 py-2 text-sm font-semibold text-nutrition-green transition hover:bg-white-green/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nutrition-green/50 disabled:opacity-50";

export const tagStyle =
  "shrink-0 rounded-full bg-nutrition-green px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white";

export const mutedTagStyle =
  "shrink-0 rounded-full bg-white-green px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-dark-green";

export const tabStyle = (active: boolean) =>
  `-mb-px border-b-2 px-4 py-2 text-sm font-semibold transition-colors ${
    active
      ? "border-nutrition-green text-nutrition-green"
      : "border-transparent text-text-muted hover:text-text-title"
  }`;

/** Botón redondeado que se queda marcado */
export const chipStyle = (active: boolean) =>
  `rounded-full border px-3 py-1 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nutrition-green/50 ${
    active
      ? "border-nutrition-green bg-nutrition-green text-white"
      : "border-nutrition-green/30 bg-white text-nutrition-green hover:bg-white-green/60"
  }`;
