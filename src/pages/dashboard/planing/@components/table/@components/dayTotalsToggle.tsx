import { useTranslation } from "react-i18next";
import { PanelBottomClose, PanelBottomOpen } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@src/store/store";
import { setRowVisibility } from "@src/store/slices/config/store";

/**
 * Muestra u oculta la barra de totales del día. Va en la columna de nombres de la fila "Generar", que no tenía otra
 * función: un sitio fijo de la tabla, no la propia barra, que se mueve con el scroll. Cambia el mismo ajuste que
 * Configuración → Teclado, "Barra fija", así que se guarda.
 */
const DayTotalsToggle = () => {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const isVisible = useAppSelector((state) => state.config.showRowsInTable.dayTotals);

  return (
    <button
      type="button"
      aria-pressed={isVisible}
      title={t("data:dashboardTable.dayTotals.toggle")}
      onClick={() => dispatch(setRowVisibility({ row: "dayTotals", isVisible: !isVisible }))}
      onKeyDown={(e) => {
        // Que la tabla no abra además el editor de la celda seleccionada (su tecla de abrir es Enter)
        if (e.key === "Enter" || e.key === " ") e.stopPropagation();
      }}
      className={`flex items-center gap-1.5 self-start rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
        isVisible
          ? "bg-dark-green text-white-green hover:bg-fade-dark-green"
          : "border border-dark-green/30 text-dark-green hover:bg-dark-green/10"
      }`}
    >
      {isVisible ? (
        <PanelBottomClose className="size-4" aria-hidden />
      ) : (
        <PanelBottomOpen className="size-4" aria-hidden />
      )}
      {t("data:dashboardTable.dayTotals.label")}
    </button>
  );
};

export default DayTotalsToggle;
