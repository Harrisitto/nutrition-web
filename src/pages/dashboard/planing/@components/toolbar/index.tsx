import type { KeyboardEvent, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ChevronsUpDown, PanelBottom, WandSparkles } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@src/store/store";
import {
  setAutoAdjustMeals,
  setDayTotalsExpanded,
  setRowVisibility,
} from "@src/store/slices/config/store";
import RowsMenu from "./@components/rowsMenu";
import { toolbarButtonStyle } from "./styles";

interface ToggleButtonProps {
  pressed: boolean;
  onToggle: () => void;
  title: string;
  icon?: ReactNode;
  disabled?: boolean;
  children: ReactNode;
}

const ToggleButton = ({ pressed, onToggle, title, icon, disabled, children }: ToggleButtonProps) => (
  <button
    type="button"
    aria-pressed={pressed}
    title={title}
    disabled={disabled}
    onClick={onToggle}
    className={toolbarButtonStyle(pressed)}
  >
    {icon}
    {children}
  </button>
);

const Divider = () => <span className="hidden h-6 w-px bg-nutrition-green/15 sm:block" aria-hidden />;

type AutoAdjustOption = "onTrainingKcalChange" | "onTrainingCarbsChange";

const AUTO_ADJUST: { option: AutoAdjustOption; label: string }[] = [
  { option: "onTrainingKcalChange", label: "data:planing.toolbar.trainingKcal" },
  { option: "onTrainingCarbsChange", label: "data:planing.toolbar.trainingCarbs" },
];

/**
 * Botonera entre la cabecera y la tabla de la planificación: la barra de totales del día (mostrarla y su detalle), el
 * ajuste automático de comidas y las filas visibles. Todo son preferencias del nutricionista; las de la barra y las filas
 * se guardan, el detalle dura la sesión.
 */
export const PlaningToolbar = () => {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const showTotals = useAppSelector((state) => state.config.showRowsInTable.dayTotals);
  const totalsExpanded = useAppSelector((state) => state.config.dayTotalsExpanded);
  const autoAdjustMeals = useAppSelector((state) => state.config.autoAdjustMeals);

  // La navegación de la tabla escucha el teclado en window: Enter o espacio sobre un botón de aquí no deben abrir
  // además la celda seleccionada
  const stopTableKeys = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " " || e.key === "Escape") e.stopPropagation();
  };

  return (
    <section
      aria-label={t("data:planing.toolbar.label")}
      onKeyDown={stopTableKeys}
      className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-nutrition-green/20 bg-white px-3 py-2 shadow-sm"
    >
      <div className="flex items-center gap-1.5">
        <ToggleButton
          pressed={showTotals}
          onToggle={() => dispatch(setRowVisibility({ row: "dayTotals", isVisible: !showTotals }))}
          title={t("data:planing.toolbar.dayTotalsHint")}
          icon={<PanelBottom className="size-4" aria-hidden />}
        >
          {t("data:dashboardTable.dayTotals.label")}
        </ToggleButton>
        <ToggleButton
          pressed={showTotals && totalsExpanded}
          disabled={!showTotals}
          onToggle={() => dispatch(setDayTotalsExpanded(!totalsExpanded))}
          title={t("data:planing.toolbar.detailHint")}
          icon={<ChevronsUpDown className="size-4" aria-hidden />}
        >
          {t("data:planing.toolbar.detail")}
        </ToggleButton>
      </div>

      <Divider />

      <div className="flex items-center gap-1.5" title={t("data:planing.autoAdjustMeals.description")}>
        <span className="flex items-center gap-1 text-xs font-semibold text-dark-green/70">
          <WandSparkles className="size-3.5 text-nutrition-green" aria-hidden />
          {t("data:planing.toolbar.autoAdjust")}
        </span>
        {AUTO_ADJUST.map(({ option, label }) => (
          <ToggleButton
            key={option}
            pressed={autoAdjustMeals[option]}
            onToggle={() => dispatch(setAutoAdjustMeals({ [option]: !autoAdjustMeals[option] }))}
            title={`${t("data:planing.autoAdjustMeals.title")}: ${t(`data:planing.autoAdjustMeals.${option}`).toLowerCase()}`}
          >
            {t(label)}
          </ToggleButton>
        ))}
      </div>

      <Divider />

      <RowsMenu />
    </section>
  );
};
