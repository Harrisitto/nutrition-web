import { useTranslation } from "react-i18next";
import type FromDate from "@src/helpers/dates";
import { useLanguageCode } from "@src/hooks/helpers/language";
import ModalShell from "@src/components/global/ModalShell";
import { dangerButtonStyle } from "@src/components/styles";
import { cancelButtonStyle } from "@src/pages/dashboard/planing/@components/shared/styles";
import { useDeletePlaning } from "@src/services/tanstack/user/planing";

interface ClearDayConfirmProps {
  date: FromDate;
  onCancel: () => void;
  /** Al terminar de borrar. Si falla, la ventana sigue abierta para reintentar */
  onDone: () => void;
}

/** Pregunta antes de borrar todo lo que hay en un día: no se puede deshacer */
const ClearDayConfirm = ({ date, onCancel, onDone }: ClearDayConfirmProps) => {
  const { t } = useTranslation();
  const language = useLanguageCode();
  const { mutate: deleteDay, isPending: isDeleting } = useDeletePlaning({ forDate: date });

  return (
    <ModalShell
      title={t("data:dashboardTable.presetDay.clearTitle", {
        day: date.toLocaleDateString(language, { weekday: "long", day: "numeric", month: "long" }),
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
            onClick={() => deleteDay(undefined, { onSuccess: onDone })}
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
