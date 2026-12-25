import { useTranslation } from "react-i18next";
import { useCloneSelection } from "../context/cloneSelection";
import { primaryButtonStyle, secondaryButtonStyle } from "../../shared/styles";

/** Primer paso: si se quiere mantener alguna receta. Avisa de lo que se sustituye en el destino */
const CloneQuestion = ({ onKeepSome }: { onKeepSome: () => void }) => {
  const { t } = useTranslation();
  // «No» confirma la selección sin tocar: solo se mantienen las que tienen candado
  const { isWeek, isSaving, confirm } = useCloneSelection();
  return (
    <>
      <div>
        <p className="text-sm font-semibold text-dark-green">
          {t(`data:dashboardTable.cloneDialog.${isWeek ? "askWeek" : "askDay"}`)}
        </p>
        <p className="text-xs text-text-muted">{t("data:dashboardTable.cloneDialog.askHint")}</p>
      </div>
      <p className="text-xs text-text-muted">
        {t(`data:dashboardTable.cloneDialog.${isWeek ? "weekWarning" : "dayWarning"}`)}
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onKeepSome} disabled={isSaving} className={secondaryButtonStyle}>
          {t("data:dashboardTable.cloneDialog.keepSome")}
        </button>
        <button
          type="button"
          autoFocus
          onClick={confirm}
          disabled={isSaving}
          className={primaryButtonStyle}
        >
          {t("data:dashboardTable.cloneDialog.keepNone")}
        </button>
      </div>
    </>
  );
};

export default CloneQuestion;
