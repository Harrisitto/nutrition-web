import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLanguageCode } from "@src/hooks/helpers/language";
import ModalShell from "@src/components/global/ModalShell";
import { dangerButtonStyle } from "@src/components/styles";
import { cancelButtonStyle } from "@src/pages/dashboard/planing/@components/shared/styles";
import { useTableActions } from "../../../../context/actions";
import type { PresetCell } from "../data";

interface ClearDayConfirmProps {
  cell: PresetCell;
  onCancel: () => void;
  /** Al terminar de borrar. Si falla, la ventana sigue abierta para reintentar */
  onDone: () => void;
}

/** Pregunta antes de borrar todo lo que hay en un día: no se puede deshacer */
const ClearDayConfirm = ({ cell, onCancel, onDone }: ClearDayConfirmProps) => {
  const { t } = useTranslation();
  const language = useLanguageCode();
  const actions = useTableActions();
  const [isDeleting, setIsDeleting] = useState(false);

  const clearDay = async () => {
    setIsDeleting(true);
    const isCleared = await cell.clear(actions);
    setIsDeleting(false);
    if (isCleared) onDone();
  };

  return (
    <ModalShell
      title={t("data:dashboardTable.presetDay.clearTitle", {
        day: cell.day.toLocaleDateString(language, { weekday: "long", day: "numeric", month: "long" }),
      })}
      onClose={onCancel}
    >
      <div className="space-y-3">
        <p className="text-sm text-dark-green">{t("data:dashboardTable.presetDay.clearWarning")}</p>
        <div className="flex flex-wrap justify-end gap-2">
          {/* El foco en cancelar: un Enter de más no borra el día */}
          <button type="button" autoFocus onClick={onCancel} disabled={isDeleting} className={cancelButtonStyle}>
            {t("system:messages.cancel")}
          </button>
          <button
            type="button"
            onClick={clearDay}
            disabled={isDeleting}
            className={dangerButtonStyle}
          >
            {t("data:dashboardTable.presetDay.clearConfirm")}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

export default ClearDayConfirm;
