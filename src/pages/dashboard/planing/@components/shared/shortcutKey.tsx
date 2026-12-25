/** Tecla de un atajo. Oculta a los lectores de pantalla: en un botón ya la dice su `aria-keyshortcuts` */
export const ShortcutKey = ({ shortcut }: { shortcut: string }) => (
  <kbd aria-hidden className="rounded border border-current px-1 font-mono text-[10px] font-bold leading-[14px] opacity-60">
    {shortcut}
  </kbd>
);
