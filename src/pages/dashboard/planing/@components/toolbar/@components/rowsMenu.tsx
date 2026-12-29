import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Eye, Settings } from "lucide-react";
import { matchesCommand } from "@src/helpers/keyboard";
import { useShortcut } from "@src/hooks/helpers/shortcut";
import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES } from "@src/hooks/navigation/routes";
import { useFetchMeals } from "@src/services/tanstack/data/meals";
import { useAppDispatch, useAppSelector } from "@src/store/store";
import {
  setMealDisplay,
  setRowVisibility,
  TABLE_ROW_SECTIONS,
  type TableRowKey,
  type TableRowSection,
} from "@src/store/slices/config/store";
import { rowChipStyle, rowsMenuLinkStyle, toolbarButtonStyle } from "../styles";
import { ShortcutKey } from "@src/pages/dashboard/planing/@components/shared/shortcutKey";

// La barra fija tiene sus propios botones en la botonera
const SECTIONS = (Object.entries(TABLE_ROW_SECTIONS) as [TableRowSection, readonly TableRowKey[]][]).filter(
  ([section]) => section !== "summaryBar",
);

// Alto aproximado del panel en una pantalla ancha: con menos sitio debajo se abre hacia arriba
const PANEL_HEIGHT = 270;

/** El botón más cercano de la línea de arriba (-1) o de abajo (1); undefined si no hay más líneas */
const closestInLine = (buttons: HTMLElement[], from: HTMLElement, direction: 1 | -1) => {
  const center = (el: HTMLElement) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  };
  const origin = center(from);
  return buttons
    .map((button) => {
      const { x, y } = center(button);
      return { button, lines: (y - origin.y) * direction, side: Math.abs(x - origin.x) };
    })
    .filter(({ lines }) => lines > 1)
    .sort((a, b) => a.lines - b.lines || a.side - b.side)[0]?.button;
};

interface RowChipProps {
  kind: "meal" | "row";
  label: string;
  isVisible: boolean;
  onToggle: () => void;
}

const RowChip = ({ kind, label, isVisible, onToggle }: RowChipProps) => (
  <button type="button" aria-pressed={isVisible} onClick={onToggle} className={rowChipStyle(kind, isVisible)}>
    {label}
  </button>
);

const Section = ({ title, className = "", children }: { title: string; className?: string; children: ReactNode }) => (
  <div role="group" aria-label={title} className={`flex flex-col gap-1.5 px-3 py-2 sm:flex-row sm:gap-3 ${className}`}>
    <span aria-hidden className="shrink-0 text-[10px] font-semibold uppercase leading-7 tracking-wider text-dark-green sm:w-28">
      {title}
    </span>
    <div className="flex flex-wrap gap-1.5">{children}</div>
  </div>
);

/**
 * Comidas y filas visibles de la tabla, sin salir de la planificación. Son los mismos ajustes guardados que
 * Configuración → Teclado, donde además se ordenan las comidas.
 */
const RowsMenu = () => {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const { navigateTo } = useAppNavigation();
  const [isOpen, setIsOpen] = useState(false);
  // Alto disponible y si se abre hacia arriba: la botonera puede quedar cerca del borde de abajo de la pantalla
  const [placement, setPlacement] = useState({ up: false, maxHeight: PANEL_HEIGHT });
  const rootRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const shortcut = useAppSelector((state) => state.config.keyboardCommands.planingToolbar.toggleRowsMenu);
  const { moveUp, moveDown, moveLeft, moveRight } = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation,
  );
  const showMealsInTable = useAppSelector((state) => state.config.showMealsInTable);
  const showRowsInTable = useAppSelector((state) => state.config.showRowsInTable);
  // Con las ocultas, para poder volver a mostrarlas; el hook ya las ordena
  const { data = [] } = useFetchMeals({ onlyVisible: false });

  const meals = data.map(({ id, name, position }) => {
    const config = showMealsInTable.find(([mealId]) => mealId === id)?.[1];
    return { id, name, isVisible: config?.isVisible ?? true, order: config?.order ?? position ?? 0 };
  });
  const rows = SECTIONS.flatMap(([, keys]) => keys);
  const total = meals.length + rows.length;
  const visibleCount =
    meals.filter((meal) => meal.isVisible).length + rows.filter((row) => showRowsInTable[row]).length;

  const setMeal = ({ id, order }: (typeof meals)[number], isVisible: boolean) =>
    dispatch(setMealDisplay({ mealId: id, isVisible, order }));
  const showAll = () => {
    meals.filter((meal) => !meal.isVisible).forEach((meal) => setMeal(meal, true));
    rows
      .filter((row) => !showRowsInTable[row])
      .forEach((row) => dispatch(setRowVisibility({ row, isVisible: true })));
    // El botón se desactiva y perdería el foco
    panelRef.current?.focus();
  };

  const toggle = () => {
    // La botonera, respecto a la que se coloca el panel
    const rect = rootRef.current?.offsetParent?.getBoundingClientRect();
    if (!rect) return;
    const below = window.innerHeight - rect.bottom - 16;
    const above = rect.top - 16;
    const up = below < PANEL_HEIGHT && above > below;
    setPlacement({ up, maxHeight: up ? above : below });
    setIsOpen((open) => !open);
  };
  useShortcut(shortcut, toggle);

  // El foco pasa al primer botón: el teclado es del panel y no de la tabla
  useEffect(() => {
    if (isOpen) panelRef.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [isOpen]);

  // Se cierra al pulsar fuera
  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [isOpen]);

  // Y al salir con el tabulador
  const handleBlur = (e: FocusEvent) => {
    if (e.relatedTarget && !rootRef.current?.contains(e.relatedTarget)) setIsOpen(false);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (!isOpen || matchesCommand(e.nativeEvent, shortcut)) return;
    // Lo demás no llega a la tabla, que escucha en window: ni mueve su celda ni copia o pega
    e.stopPropagation();
    if (e.key === "Escape") return setIsOpen(false);
    if (![moveUp, moveDown, moveLeft, moveRight].includes(e.key)) return;
    e.preventDefault();
    const buttons = [...(panelRef.current?.querySelectorAll<HTMLElement>("button:enabled") ?? [])];
    const current = buttons.findIndex((button) => button === document.activeElement);
    if (current === -1) return buttons[0]?.focus();
    const next = {
      [moveLeft]: buttons.at(current - 1),
      [moveRight]: buttons[(current + 1) % buttons.length],
      [moveUp]: closestInLine(buttons, buttons[current], -1),
      [moveDown]: closestInLine(buttons, buttons[current], 1),
    }[e.key];
    next?.focus();
  };

  return (
    <div ref={rootRef} onKeyDown={handleKeyDown} onBlur={handleBlur}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-keyshortcuts={shortcut}
        title={`${t("data:planing.toolbar.rowsHint")} (${shortcut})`}
        onClick={toggle}
        className={toolbarButtonStyle(isOpen)}
      >
        <Eye className="size-4" aria-hidden />
        {t("data:planing.toolbar.rows")}
        <span className="tabular-nums opacity-70">
          {visibleCount}/{total}
        </span>
        <ShortcutKey shortcut={shortcut} />
      </button>

      {isOpen && (
        // Colocado respecto a la botonera, para que quepa a lo ancho también en el móvil
        <div
          ref={panelRef}
          role="dialog"
          aria-label={t("data:planing.toolbar.rows")}
          // Al pulsar un hueco del panel el foco se queda en él
          tabIndex={-1}
          style={{ maxHeight: placement.maxHeight }}
          className={`absolute inset-x-0 z-30 flex max-w-3xl flex-col overflow-hidden rounded-2xl border-2 border-dark-green bg-white shadow-2xl shadow-dark-green/50 outline-none ${
            placement.up ? "bottom-full mb-1.5" : "top-full mt-1.5"
          }`}
        >
          <div className="divide-y divide-dark-green/25 overflow-y-auto">
            <Section title={t("data:planing.toolbar.meals")} className="bg-nutrition-green/15">
              {meals.map((meal) => (
                <RowChip
                  key={meal.id}
                  kind="meal"
                  label={meal.name}
                  isVisible={meal.isVisible}
                  onToggle={() => setMeal(meal, !meal.isVisible)}
                />
              ))}
            </Section>
            {SECTIONS.map(([section, keys]) => (
              <Section key={section} title={t(`forms:dashboardRows.sections.${section}`)}>
                {keys.map((row) => (
                  <RowChip
                    key={row}
                    kind="row"
                    label={t(`forms:dashboardRows.rows.${row}`)}
                    isVisible={showRowsInTable[row]}
                    onToggle={() => dispatch(setRowVisibility({ row, isVisible: !showRowsInTable[row] }))}
                  />
                ))}
              </Section>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-dark-green/25 px-1.5 py-1">
            <button type="button" onClick={showAll} disabled={visibleCount === total} className={rowsMenuLinkStyle}>
              <Eye className="size-3.5" aria-hidden />
              {t("data:planing.toolbar.showAll")}
            </button>
            <button type="button" onClick={() => navigateTo(APP_ROUTES.KEYBOARD)} className={rowsMenuLinkStyle}>
              <Settings className="size-3.5" aria-hidden />
              {t("data:planing.toolbar.moreOptions")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default RowsMenu;
