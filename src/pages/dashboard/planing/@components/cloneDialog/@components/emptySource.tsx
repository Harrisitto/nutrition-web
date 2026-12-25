import { useTranslation } from "react-i18next";
import { useCloneSelection } from "../context/cloneSelection";
import { primaryButtonStyle, secondaryButtonStyle } from "../../shared/styles";

/** El origen no tiene recetas y el destino sí tiene algo: no hay nada que elegir, solo avisar de lo que se pierde */
const CloneEmptySource = () => {
  const { t } = useTranslation();
  const { isWeek, isSaving, confirm, close } = useCloneSelection();
  return (
    <>
      <div>
        <p className="text-sm font-semibold text-dark-green">
          {t(`data:dashboardTable.cloneDialog.${isWeek ? "emptyWeek" : "emptyDay"}`)}
        </p>
        <p className="text-xs text-text-muted">
          {t(`data:dashboardTable.cloneDialog.${isWeek ? "weekWarning" : "dayWarning"}`)}
        </p>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        {/* El foco en cancelar: un Enter de más no borra el destino */}
        <button
          type="button"
          autoFocus
          onClick={close}
          disabled={isSaving}
          className={secondaryButtonStyle}
        >
          {t("system:messages.cancel")}
        </button>
        <button type="button" onClick={confirm} disabled={isSaving} className={primaryButtonStyle}>
          {t("data:dashboardTable.cloneDialog.cloneAnyway")}
        </button>
      </div>
    </>
  );
};

export default CloneEmptySource;
