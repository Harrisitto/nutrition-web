/** Tecla que pulsa el botón que la contiene. Oculta a los lectores de pantalla: el botón ya lleva `aria-keyshortcuts` */
export const ShortcutKey = ({ shortcut }: { shortcut: string }) => (
  <kbd aria-hidden className="rounded border border-current px-1 font-mono text-[10px] font-bold leading-[14px] opacity-60">
    {shortcut}
  </kbd>
);
