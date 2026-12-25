// Look & feel shared across the whole weekly-meals table. Built only from the
// custom palette in tailwind.config.js — no `white`/`gray-*` fills, no border
// utilities. Structure comes from background contrast and spacing instead.

const headerVisual =
  "bg-nutrition-green px-3 py-2 text-xs font-bold uppercase tracking-wide text-white-green";

// Section-header rows span the full table width as a plain <td>, so this
// variant must stay block-level (a `<td>` can't be `display: flex`).
export const sectionHeaderTdStyle = `${headerVisual} text-center`;

// Same look, usable inside a <div>/<button> (row-label cell, preset-day cell).
// Alto fijo: la etiqueta de la fila y los días miden lo mismo (un h-full no se
// aplica dentro de un <td>).
export const sectionHeaderBoxStyle = `${headerVisual} flex h-[50px] w-full flex-col items-center justify-center text-center`;

export const rowLabelStyle =
  "flex h-full min-w-[168px] flex-col justify-center gap-0.5 px-3 py-2 text-text-title";

// Text that doesn't fit is cut with an ellipsis and revealed on hover by
// wrapping inside the same width, so content never widens the day column.
export const overflowRevealStyle =
  "truncate hover:whitespace-normal hover:[overflow-wrap:anywhere]";

// Same reveal, forced (e.g. the keyboard-selected cell). Use together with
// `overflowRevealStyle` inside an `ExpandableCell` so it grows over its
// neighbours instead of stretching the row.
export const expandedRevealStyle = "whitespace-normal [overflow-wrap:anywhere]";

// Base chip look shared by every interactive/data cell in the day columns.
export const cellChipStyle =
  "w-full cursor-pointer rounded-lg bg-fade-green/10 px-2 py-1.5 text-center text-xs font-medium text-text-body transition-colors";

export const displayChipStyle =
  `${overflowRevealStyle} w-full rounded-lg bg-fade-green/10 px-2 py-1.5 text-center text-xs font-semibold text-dark-green`;

// Icon button over a cell (edit amounts).
export const cellIconButtonStyle =
  "rounded-md bg-white-green/80 p-0.5 text-dark-green hover:bg-white-green";

// Keyboard-selection indicator for cells on the pale chip backgrounds
// (meal/numeric/text/display cells). Nutrition-blue has enough luminance
// contrast against those light fills to read clearly.
export const highlightRingStyle = "ring-2 ring-inset ring-nutrition-blue";

// Same indicator, for cells on the dark nutrition-green header bar (the
// preset row). The ring goes outside the green box, over the light table
// background: inside it, a light ring blends with the background and the cell
// looks smaller than the others.
export const highlightRingOnDarkStyle =
  "ring-2 ring-nutrition-blue ring-offset-2 ring-offset-white-green";
