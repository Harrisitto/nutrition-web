import { useTranslation } from "react-i18next";
import { sectionStyle } from "../../styles";

/** Anamnesis y contexto del cliente. Sin construir: se diseña después de la pestaña de cálculo */
export const ClientRecord = () => {
  const { t } = useTranslation();
  return <p className={`${sectionStyle} text-text-muted`}>{t("data:clientPage.record.pending")}</p>;
};
