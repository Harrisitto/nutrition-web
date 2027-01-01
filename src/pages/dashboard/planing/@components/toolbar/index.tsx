import type { KeyboardEvent, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { GraduationCap, PanelBottom, Salad, Target, UserRound, WandSparkles } from "lucide-react";
import { useShortcut } from "@src/hooks/helpers/shortcut";
import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES } from "@src/hooks/navigation/routes";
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

interface ToolbarButtonProps {
  /** Solo los que se quedan marcados */
  pressed?: boolean;
  onPress: () => void;
  title: string;
  /** Tecla que hace lo mismo que pulsar el botón */
  shortcut: string;
  icon?: ReactNode;
  children: ReactNode;
}

const ToolbarButton = ({ pressed, onPress, title, shortcut, icon, children }: ToolbarButtonProps) => {
  useShortcut(shortcut, onPress);

  return (
    <button
      type="button"
      aria-pressed={pressed}
      aria-keyshortcuts={shortcut}
      title={`${title} (${shortcut})`}
      onClick={onPress}
      className={toolbarButtonStyle(pressed ?? false)}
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
 * la tabla: la barra de totales del día, las filas visibles y si las comidas son las del cliente; después, las notas, asignar una temática o una dieta al cliente y abrir su pauta; a la derecha, el ajuste automático de comidas. Lo demás
 * son preferencias guardadas del nutricionista. El detalle de la barra se abre desde la propia barra.
 */
export const PlaningToolbar = () => {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const { navigateTo } = useAppNavigation();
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
        <ToolbarButton
          pressed={showTotals}
          onPress={() => dispatch(setRowVisibility({ row: "dayTotals", isVisible: !showTotals }))}
          title={t("data:planing.toolbar.dayTotalsHint")}
          shortcut={shortcuts.toggleDayTotals}
          icon={<PanelBottom className="size-4" aria-hidden />}
        >
          {t("data:dashboardTable.dayTotals.label")}
        </ToolbarButton>
        <RowsMenu />
        <ToolbarButton
          pressed={showUsualMeals}
          onPress={() => dispatch(setShowUsualMeals(!showUsualMeals))}
          title={t("data:planing.toolbar.usualMealsHint")}
          shortcut={shortcuts.toggleUsualMeals}
          icon={<UserRound className="size-4" aria-hidden />}
        >
          {t("data:planing.toolbar.usualMeals")}
        </ToolbarButton>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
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
        <ToolbarButton
          onPress={() => navigateTo(APP_ROUTES.FORM_MEASURE)}
          title={t("data:planing.toolbar.planHint")}
          shortcut={shortcuts.openPlan}
          icon={<Target className="size-4" aria-hidden />}
        >
          {t("data:planing.toolbar.plan")}
        </ToolbarButton>
      </div>

      <div className="ml-auto flex items-center gap-1.5" title={t("data:planing.autoAdjustMeals.description")}>
        <span className="flex items-center gap-1 text-xs font-semibold text-dark-green/70">
          <WandSparkles className="size-3.5 text-nutrition-green" aria-hidden />
          {t("data:planing.toolbar.autoAdjust")}
        </span>
        {AUTO_ADJUST.map(({ option, label, command }) => (
          <ToolbarButton
            key={option}
            pressed={autoAdjustMeals[option]}
            onPress={() => dispatch(setAutoAdjustMeals({ [option]: !autoAdjustMeals[option] }))}
            title={`${t("data:planing.autoAdjustMeals.title")}: ${t(`data:planing.autoAdjustMeals.${option}`).toLowerCase()}`}
            shortcut={shortcuts[command]}
          >
            {t(label)}
          </ToolbarButton>
        ))}
      </div>
    </section>
  );
};
