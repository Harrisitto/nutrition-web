// Botón de la botonera: verde oscuro cuando está activo, con contorno cuando no
export const toolbarButtonStyle = (pressed: boolean) =>
  `flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
    pressed
      ? "border border-dark-green bg-dark-green text-white-green hover:bg-fade-dark-green"
      : "border border-dark-green/25 text-dark-green hover:bg-dark-green/10"
  }`;

const ROW_CHIP_VISIBLE = {
  meal: "border-dark-green bg-dark-green text-white-green hover:bg-fade-dark-green",
  row: "border-nutrition-green/50 bg-nutrition-green/20 text-dark-green hover:bg-nutrition-green/30",
};

// Botón del panel de filas visibles: las comidas en verde oscuro y las demás filas en verde claro; tachado si está oculta
export const rowChipStyle = (kind: keyof typeof ROW_CHIP_VISIBLE, isVisible: boolean) =>
  `rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-blue-500 ${
    isVisible
      ? ROW_CHIP_VISIBLE[kind]
      : "border-dashed border-dark-green/30 bg-white text-dark-green/60 line-through hover:bg-dark-green/10"
  }`;

// Acciones del pie del panel de filas visibles
export const rowsMenuLinkStyle =
  "flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-nutrition-green hover:bg-white-green disabled:opacity-40 disabled:hover:bg-transparent";
