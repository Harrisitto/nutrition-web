import { useTranslation } from "react-i18next";
import { primaryButtonStyle, secondaryButtonStyle } from "../styles";

interface CloneQuestionProps {
  isWeek: boolean;
  isSaving: boolean;
  /** «No»: clonar como siempre */
  onKeepNone: () => void;
  /** «Sí»: elegir cuáles */
  onKeepSome: () => void;
}

/** Primer paso: si se quiere mantener alguna receta. Avisa de lo que se sustituye en el destino */
const CloneQuestion = ({ isWeek, isSaving, onKeepNone, onKeepSome }: CloneQuestionProps) => {
  const { t } = useTranslation();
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
          onClick={onKeepNone}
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
