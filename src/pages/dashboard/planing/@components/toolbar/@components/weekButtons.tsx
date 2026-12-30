import { useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import FromDate from "@src/helpers/dates";
import { isTyping } from "@src/helpers/keyboard";
import { useAppDispatch, useAppSelector } from "@src/store/store";
import { setSelectedDay } from "@src/store/slices/config/store";
import { ShortcutKey } from "@src/pages/dashboard/planing/@components/shared/shortcutKey";
import { toolbarButtonStyle } from "../styles";

/** Semana anterior y siguiente de la planificación, también con Ctrl + flecha izquierda o derecha */
const WeekButtons = () => {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const selectedDay = useAppSelector((state) => state.config.selectedDay);

  // Mismo día de la semana: la celda resaltada no cambia de sitio
  const moveWeek = useCallback(
    (weeks: 1 | -1) => dispatch(setSelectedDay(new FromDate(selectedDay).incrementDay(7 * weeks).save())),
    [dispatch, selectedDay],
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      // En un campo mueve el cursor palabra a palabra. Con una ventana, una ficha o un panel abiertos, la tecla es suya
      if (isTyping(e) || document.querySelector('[role="dialog"]')) return;
      // La tabla no mueve además la selección: no atiende lo que ya viene con preventDefault. Tampoco al mantenerla
      // pulsada, que aquí solo cuenta una vez
      e.preventDefault();
      if (!e.repeat) moveWeek(e.key === "ArrowLeft" ? -1 : 1);
    };

    // En captura: antes que la navegación de la tabla, que también escucha en window
    window.addEventListener("keydown", handleKeyDown, { capture: true });
    return () => window.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [moveWeek]);

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        aria-label={t("data:planing.toolbar.previousWeek")}
        aria-keyshortcuts="Control+ArrowLeft"
        title={`${t("data:planing.toolbar.previousWeek")} (Ctrl + ←)`}
        onClick={() => moveWeek(-1)}
        className={toolbarButtonStyle(false)}
      >
        <ChevronLeft className="size-4" aria-hidden />
        <ShortcutKey shortcut="Ctrl ←" />
      </button>
      <button
        type="button"
        aria-label={t("data:planing.toolbar.nextWeek")}
        aria-keyshortcuts="Control+ArrowRight"
        title={`${t("data:planing.toolbar.nextWeek")} (Ctrl + →)`}
        onClick={() => moveWeek(1)}
        className={toolbarButtonStyle(false)}
      >
        <ShortcutKey shortcut="Ctrl →" />
        <ChevronRight className="size-4" aria-hidden />
      </button>
    </div>
  );
};

export default WeekButtons;
