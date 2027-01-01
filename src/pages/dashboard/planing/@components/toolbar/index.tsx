import type { KeyboardEvent, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { GraduationCap, PanelBottom, Salad, UserRound, WandSparkles } from "lucide-react";
import { useShortcut } from "@src/hooks/helpers/shortcut";
import { useAppDispatch, useAppSelector } from "@src/store/store";
import { setAutoAdjustMeals, setRowVisibility, setShowUsualMeals } from "@src/store/slices/config/store";
import WeekButtons from "./@components/weekButtons";
import RowsMenu from "./@components/rowsMenu";
import DialogButton from "./@components/dialogButton";
import NotesButton from "./@components/notesButton";
import AssignThemeDialog from "./@components/assignThemeDialog";
import AssignDietDialog from "./@components/assignDietDialog";
import { ShortcutKey } from "@src/pages/dashboard/planing/@components/shared/shortcutKey";
import { toolbarButtonStyle } from "./styles";

interface ToggleButtonProps {
  pressed: boolean;
  onToggle: () => void;
  title: string;
  /** Tecla que hace lo mismo que pulsar el botón */
  shortcut: string;
  icon?: ReactNode;
  children: ReactNode;
}

const ToggleButton = ({ pressed, onToggle, title, shortcut, icon, children }: ToggleButtonProps) => {
  useShortcut(shortcut, onToggle);

  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-keyshortcuts={shortcut}
      title={`${title} (${shortcut})`}
      onClick={onToggle}
      className={toolbarButtonStyle(pressed)}
    >
      {icon}
      {children}
      <ShortcutKey shortcut={shortcut} />
    </button>
  );
};

type AutoAdjustOption = "onTrainingKcalChange" | "onTrainingCarbsChange";

const AUTO_ADJUST: { option: AutoAdjustOption; label: string; command: "toggleTrainingKcal" | "toggleTrainingCarbs" }[] = [
  { option: "onTrainingKcalChange", label: "data:planing.toolbar.trainingKcal", command: "toggleTrainingKcal" },
  { option: "onTrainingCarbsChange", label: "data:planing.toolbar.trainingCarbs", command: "toggleTrainingCarbs" },
];

/**
 * Botonera entre la cabecera y la tabla de la planificación. A la izquierda, cambiar de semana y lo que se ve en
 * la tabla: la barra de totales del día, las filas visibles y si las comidas son las del cliente; después, las notas y asignar una temática o una dieta al cliente; a la derecha, el ajuste automático de comidas. Lo demás
 * son preferencias guardadas del nutricionista. El detalle de la barra se abre desde la propia barra.
 */
export const PlaningToolbar = () => {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const showTotals = useAppSelector((state) => state.config.showRowsInTable.dayTotals);
  const autoAdjustMeals = useAppSelector((state) => state.config.autoAdjustMeals);
  const showUsualMeals = useAppSelector((state) => state.config.showUsualMeals);
  const shortcuts = useAppSelector((state) => state.config.keyboardCommands.planingToolbar);

  // La navegación de la tabla escucha el teclado en window: Enter o espacio sobre un botón de aquí no deben abrir
  // además la celda seleccionada
  const stopTableKeys = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " " || e.key === "Escape") e.stopPropagation();
  };

  return (
    // z-30: el menú de filas se abre sobre la tabla, cuya columna fija, celdas arrastradas y barra de totales llegan
    // hasta z-20
    <section
      aria-label={t("data:planing.toolbar.label")}
      onKeyDown={stopTableKeys}
      className="sticky top-0 z-30 mb-2 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-nutrition-green/20 bg-white px-3 py-2 shadow-sm"
    >
      <WeekButtons />

      <div className="flex items-center gap-1.5">
        <ToggleButton
          pressed={showTotals}
          onToggle={() => dispatch(setRowVisibility({ row: "dayTotals", isVisible: !showTotals }))}
          title={t("data:planing.toolbar.dayTotalsHint")}
          shortcut={shortcuts.toggleDayTotals}
          icon={<PanelBottom className="size-4" aria-hidden />}
        >
          {t("data:dashboardTable.dayTotals.label")}
        </ToggleButton>
        <RowsMenu />
        <ToggleButton
          pressed={showUsualMeals}
          onToggle={() => dispatch(setShowUsualMeals(!showUsualMeals))}
          title={t("data:planing.toolbar.usualMealsHint")}
          shortcut={shortcuts.toggleUsualMeals}
          icon={<UserRound className="size-4" aria-hidden />}
        >
          {t("data:planing.toolbar.usualMeals")}
        </ToggleButton>
      </div>

      <div className="flex items-center gap-1.5">
        <NotesButton />
        <DialogButton
          label={t("data:appointments.assign.theme")}
          title={t("data:appointments.assign.title")}
          shortcut={shortcuts.assignTheme}
          icon={<GraduationCap className="size-4" aria-hidden />}
        >
          {(close) => <AssignThemeDialog onClose={close} />}
        </DialogButton>
        <DialogButton
          label={t("data:planing.toolbar.diet")}
          title={t("data:diets.client.assignTitle")}
          shortcut={shortcuts.assignDiet}
          icon={<Salad className="size-4" aria-hidden />}
        >
          {(close) => <AssignDietDialog onClose={close} />}
        </DialogButton>
      </div>

      <div className="ml-auto flex items-center gap-1.5" title={t("data:planing.autoAdjustMeals.description")}>
        <span className="flex items-center gap-1 text-xs font-semibold text-dark-green/70">
          <WandSparkles className="size-3.5 text-nutrition-green" aria-hidden />
          {t("data:planing.toolbar.autoAdjust")}
        </span>
        {AUTO_ADJUST.map(({ option, label, command }) => (
          <ToggleButton
            key={option}
            pressed={autoAdjustMeals[option]}
            onToggle={() => dispatch(setAutoAdjustMeals({ [option]: !autoAdjustMeals[option] }))}
            title={`${t("data:planing.autoAdjustMeals.title")}: ${t(`data:planing.autoAdjustMeals.${option}`).toLowerCase()}`}
            shortcut={shortcuts[command]}
          >
            {t(label)}
          </ToggleButton>
        ))}
      </div>
    </section>
  );
};
