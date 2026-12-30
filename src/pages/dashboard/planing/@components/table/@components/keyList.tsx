import type { ReactNode } from "react";
import { ShortcutKey } from "@src/pages/dashboard/planing/@components/shared/shortcutKey";

/** Una tecla y lo que hace. Dentro de `KeyList` */
export const KeyRow = ({ shortcut, text }: { shortcut: string; text: string }) => (
  <span className="contents">
    <span className="whitespace-nowrap">
      <ShortcutKey shortcut={shortcut} />
    </span>
    <span className="truncate">{text}</span>
  </span>
);

/** Teclas en una columna y lo que hacen en la otra */
export const KeyList = ({ children }: { children: ReactNode }) => (
  <span className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-1.5 gap-y-0.5">{children}</span>
);
