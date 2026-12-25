import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Eye, Settings } from "lucide-react";
import InputComponent from "@src/components/input";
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
import { toolbarButtonStyle } from "../styles";
import { ShortcutKey } from "@src/pages/dashboard/planing/@components/shared/shortcutKey";

// La barra fija tiene sus propios botones en la botonera
const SECTIONS = (Object.entries(TABLE_ROW_SECTIONS) as [TableRowSection, readonly TableRowKey[]][]).filter(
  ([section]) => section !== "summaryBar",
);

const ToggleRow = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <li>
    <label className="flex cursor-pointer items-center justify-between gap-3 px-3 py-1.5 hover:bg-white-green">
      <span className={`truncate text-sm ${checked ? "text-dark-green" : "text-text-muted line-through"}`}>{label}</span>
      <InputComponent.Toggle checked={checked} onChange={onChange} />
    </label>
  </li>
);

const SectionTitle = ({ children }: { children: string }) => (
  <p className="border-y border-nutrition-green/10 bg-white-green px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
    {children}
  </p>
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
  const [placement, setPlacement] = useState({ up: false, maxHeight: 480 });
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const shortcut = useAppSelector((state) => state.config.keyboardCommands.planingToolbar.toggleRowsMenu);
  const showMealsInTable = useAppSelector((state) => state.config.showMealsInTable);
  const showRowsInTable = useAppSelector((state) => state.config.showRowsInTable);
  // Con las ocultas, para poder volver a mostrarlas; el hook ya las ordena
  const { data: meals = [] } = useFetchMeals({ onlyVisible: false });

  const mealConfig = (mealId: number, position: number | null) => {
    const config = showMealsInTable.find(([id]) => id === mealId)?.[1];
    return { isVisible: config?.isVisible ?? true, order: config?.order ?? position ?? 0 };
  };
  const rows = SECTIONS.flatMap(([, keys]) => keys);
  const visibleCount =
    meals.filter((meal) => mealConfig(meal.id, meal.position).isVisible).length +
    rows.filter((row) => showRowsInTable[row]).length;

  const toggle = () => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const below = window.innerHeight - rect.bottom - 16;
    const above = rect.top - 16;
    const up = below < 320 && above > below;
    setPlacement({ up, maxHeight: Math.min(480, up ? above : below) });
    setIsOpen((open) => !open);
  };
  useShortcut(shortcut, toggle);

  // Se cierra al pulsar fuera o con Escape
  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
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
          {visibleCount}/{meals.length + rows.length}
        </span>
        <ShortcutKey shortcut={shortcut} />
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label={t("data:planing.toolbar.rows")}
          style={{ maxHeight: placement.maxHeight }}
          className={`absolute left-0 z-30 flex w-72 flex-col overflow-hidden rounded-xl border border-nutrition-green/20 bg-white shadow-lg ${
            placement.up ? "bottom-full mb-1" : "top-full mt-1"
          }`}
        >
          <div className="overflow-y-auto">
            <SectionTitle>{t("data:planing.toolbar.meals")}</SectionTitle>
            <ul>
              {meals.map((meal) => {
                const { isVisible, order } = mealConfig(meal.id, meal.position);
                return (
                  <ToggleRow
                    key={meal.id}
                    label={meal.name}
                    checked={isVisible}
                    onChange={(visible) => dispatch(setMealDisplay({ mealId: meal.id, isVisible: visible, order }))}
                  />
                );
              })}
            </ul>
            {SECTIONS.map(([section, keys]) => (
              <div key={section}>
                <SectionTitle>{t(`forms:dashboardRows.sections.${section}`)}</SectionTitle>
                <ul>
                  {keys.map((row) => (
                    <ToggleRow
                      key={row}
                      label={t(`forms:dashboardRows.rows.${row}`)}
                      checked={showRowsInTable[row]}
                      onChange={(visible) => dispatch(setRowVisibility({ row, isVisible: visible }))}
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => navigateTo(APP_ROUTES.KEYBOARD)}
            className="flex items-center gap-1.5 border-t border-nutrition-green/15 px-3 py-2 text-xs font-semibold text-nutrition-green hover:bg-white-green"
          >
            <Settings className="size-3.5" aria-hidden />
            {t("data:planing.toolbar.moreOptions")}
          </button>
        </div>
      )}
    </div>
  );
};

export default RowsMenu;
