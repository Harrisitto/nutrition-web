import { confirmButtonStyle } from "@src/pages/dashboard/planing/@components/shared/styles";
import { useTranslation } from "react-i18next";

/**
 * Aviso al cerrar con cambios sin guardar (useLeaveGuard). «Seguir editando» lleva el foco: Enter no hace perder
 * nada, y Esc lo quita. Va encima de los botones de la ventana, que siguen ahí para guardar
 */
const LeaveWarning = ({
  onStay,
  onLeave,
}: {
  onStay: () => void;
  onLeave: () => void;
}) => {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2"
    >
      {/* En una ventana estrecha (el lápiz) los botones bajan a la línea siguiente y el texto queda en una */}
      <p className="min-w-[10rem] flex-1 text-xs text-amber-800">
        {t("data:dashboardTable.unsavedChanges.text")}
      </p>
      <div className="ml-auto flex gap-2">
        <button
          type="button"
          onClick={onLeave}
          className="rounded-md border border-nutrition-red/30 px-3 py-1.5 text-xs font-semibold text-nutrition-red transition-colors hover:bg-nutrition-red/10"
        >
          {t("data:dashboardTable.unsavedChanges.leave")}
        </button>
        <button
          type="button"
          autoFocus
          onClick={onStay}
          className={confirmButtonStyle}
        >
          {t("data:dashboardTable.unsavedChanges.stay")}
        </button>
      </div>
    </div>
  );
};

export default LeaveWarning;
