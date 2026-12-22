// Celda que se mantiene. Único sitio donde se elige su color
const keptStyle = "border-nutrition-blue bg-nutrition-blue/15";

export const cloneCellStyle = (isKept: boolean) =>
  `flex h-full items-start rounded-lg border transition-colors ${
    isKept ? keptStyle : "border-nutrition-green/20 bg-white hover:border-nutrition-green/50"
  }`;

export const emptyCellStyle =
  "flex h-full items-center justify-center rounded-lg bg-fade-green/10 p-1.5 text-center text-[11px] italic text-text-muted opacity-60";

// Cabecera de una comida, un día o «Todas»; con candado, con el color de las que se mantienen
export const groupButtonStyle = (isLocked: boolean) =>
  `flex w-full items-center gap-1 rounded-md px-1.5 py-1 text-left text-xs font-semibold text-dark-green transition-colors ${
    isLocked ? "bg-nutrition-blue/15 hover:bg-nutrition-blue/25" : "hover:bg-nutrition-green/10"
  }`;

export const secondaryButtonStyle =
  "rounded-md border border-nutrition-green/30 px-3 py-2 text-xs font-semibold text-dark-green transition-colors hover:bg-nutrition-green/10 disabled:opacity-50";

export const primaryButtonStyle =
  "rounded-md bg-dark-green px-3 py-2 text-xs font-semibold text-white-green disabled:opacity-50";
