import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES } from "@src/hooks/navigation/routes";
import { canLeavePage } from "@src/hooks/navigation/unsavedChanges";
import { BackButton } from "../../races/components/backButton";

/** Página que se abre desde los botones de la cabecera de la planificación (preajustes, medidas, recetas, dieta y
 * consultas): el botón de arriba vuelve a ella, con el mismo cliente y la misma semana */
export const ClientTab = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation();
  const { navigateTo } = useAppNavigation();

  return (
    <>
      <BackButton
        label={t("data:dashboardTable.navigation.backToPlaning")}
        onBack={() => {
          if (canLeavePage()) navigateTo(APP_ROUTES.DASHBOARD);
        }}
      />
      {children}
    </>
  );
};
