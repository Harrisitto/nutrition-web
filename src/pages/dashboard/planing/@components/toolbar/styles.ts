// Botón de la botonera: verde oscuro cuando está activo, con contorno cuando no
export const toolbarButtonStyle = (pressed: boolean) =>
  `flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
    pressed
      ? "border border-dark-green bg-dark-green text-white-green hover:bg-fade-dark-green"
      : "border border-dark-green/25 text-dark-green hover:bg-dark-green/10"
  }`;
