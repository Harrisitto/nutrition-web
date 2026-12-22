import { ConfigurationPages } from "@src/pages/configuration/@components/title";
import { useTranslation } from "react-i18next";
import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES } from "@src/hooks/navigation/routes";
import { TitleRegion, TitleUser } from "./components/text";
import { Select } from "./components/language";
import {
  DeleteAccount,
  DownloadData,
  ManageSubscription,
  SignOut,
} from "./components/buttons";

export const ManageAuthState = () => {
  const { t } = useTranslation();
  const { navigateTo } = useAppNavigation();

  return (
    <ConfigurationPages
      title={t("data:configuration.sections.authManagement.title")}
      description={t("data:configuration.sections.authManagement.description")}
    >
      <div className="max-w-4xl space-y-8 py-4 animate-fade-in">
        <TitleRegion />

        <div className="mt-6">
          <Select />
        </div>

        {/* Sección 2: Gestión de Cuenta / Sesión */}

        <TitleUser />

        <div className="mt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p className="text-text-muted text-sm md:text-base max-w-md">
            {t("data:configuration.sections.authManagement.signOutWarning")}
          </p>

          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <SignOut />
            <ManageSubscription />
          </div>
        </div>

        {/* Sección 3: derechos sobre los datos (RGPD arts. 15, 17 y 20) */}
        <div className="mt-6 space-y-3">
          <h2 className="text-lg font-semibold text-text-title">
            {t("data:configuration.sections.authManagement.dataRights.title")}
          </h2>
          <p className="text-text-muted text-sm md:text-base max-w-md">
            {t(
              "data:configuration.sections.authManagement.dataRights.description",
            )}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <DownloadData />
            <DeleteAccount />
          </div>
          <p className="text-sm text-text-muted">
            <button
              type="button"
              onClick={() => navigateTo(APP_ROUTES.PRIVACY_POLICY)}
              className="underline hover:text-dark-green"
            >
              {t("data:configuration.sections.authManagement.privacyPolicy")}
            </button>{" "}
            {t("data:configuration.sections.authManagement.privacyPolicyHint")}
          </p>
        </div>
      </div>
    </ConfigurationPages>
  );
};
