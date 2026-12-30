import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ShortcutKey } from "@src/pages/dashboard/planing/@components/shared/shortcutKey";
import { useAppSelector } from "@src/store/store";

// Las letras, en mayúscula como en el teclado
const keyLabel = (key: string) => (key.length === 1 ? key.toUpperCase() : key);

/** Una tecla y lo que hace. Dentro de `KeyList` */
export const KeyRow = ({ shortcut, text }: { shortcut: string; text: string }) => (
  <span className="contents">
    <span className="whitespace-nowrap">
      <ShortcutKey shortcut={keyLabel(shortcut)} />
    </span>
    <span className="truncate">{text}</span>
  </span>
);

/** Teclas en una columna y lo que hacen en la otra */
export const KeyList = ({ children }: { children: ReactNode }) => (
  <span className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-1.5 gap-y-0.5">{children}</span>
);

/** Que con Mayús hay más información, si no se ha quitado en la configuración; sin `showText`, solo la tecla. Oculto a los lectores de pantalla, que lo repetirían */
export const MoreInfoHint = ({ showText = true }: { showText?: boolean }) => {
  const { t } = useTranslation();
  const isShown = useAppSelector((state) => state.config.defaults.showShiftHint);
  if (!isShown) return null;
  return (
    <span aria-hidden className="flex shrink-0 items-center gap-1">
      <ShortcutKey shortcut="⇧" />
      {showText && t("data:dashboardTable.legend.more")}
    </span>
  );
};
