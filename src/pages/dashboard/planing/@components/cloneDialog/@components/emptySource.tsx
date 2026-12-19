import { useTranslation } from "react-i18next";
import { primaryButtonStyle, secondaryButtonStyle } from "../styles";

interface CloneEmptySourceProps {
  isWeek: boolean;
  isSaving: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/** El origen no tiene recetas y el destino sí tiene algo: no hay nada que elegir, solo avisar de lo que se pierde */
const CloneEmptySource = ({ isWeek, isSaving, onConfirm, onClose }: CloneEmptySourceProps) => {
  const { t } = useTranslation();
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
          onClick={onClose}
          disabled={isSaving}
          className={secondaryButtonStyle}
        >
          {t("system:messages.cancel")}
        </button>
        <button type="button" onClick={onConfirm} disabled={isSaving} className={primaryButtonStyle}>
          {t("data:dashboardTable.cloneDialog.cloneAnyway")}
        </button>
      </div>
    </>
  );
};

export default CloneEmptySource;
