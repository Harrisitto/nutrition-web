import { useTranslation } from "react-i18next";
import { Settings2 } from "lucide-react";
import { cardStyle } from "@src/components/styles";
import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES } from "@src/hooks/navigation/routes";
import { SectionLoading } from "@src/components/global/Animations";
import { useFetchSingleUser } from "@src/services/tanstack/user/profile";
import { ClientDietSelect } from "@src/components/shared/diet/clientDietSelect";
import { DietEditor } from "../@components/dietEditor";
import { PendingRequests } from "../@components/pendingRequests";
import { inputStyle } from "../@components/styles";

// Dieta del cliente seleccionado: elegir cual tiene, sus recetas propias por comida y sus peticiones
const PageClientDiet = () => {
  const { t } = useTranslation();
  const { navigateTo } = useAppNavigation();
  const clientQ = useFetchSingleUser();

  const client = clientQ.data;
  if (clientQ.isLoading) return <SectionLoading />;
  if (!client) return null;

  const dietId = client.diet_id;

  return (
    <div className="m-4 space-y-6">
      <header className="animate-fade-in border-l-4 border-nutrition-green pl-4">
        <h1 className="text-2xl font-bold text-text-title md:text-3xl">
          {t("data:diets.client.title", { name: client.name })}
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-text-muted">{t("data:diets.client.description")}</p>
      </header>

      <div className={`${cardStyle} flex flex-wrap items-center gap-3 p-3`}>
        <label htmlFor="client-diet" className="text-sm font-medium text-text-title">
          {t("data:diets.client.select")}
        </label>
        <ClientDietSelect
          id="client-diet"
          clientId={client.id}
          dietId={dietId}
          className={`${inputStyle} w-auto min-w-56`}
        />
        <button
          type="button"
          onClick={() => navigateTo(APP_ROUTES.DIETS)}
          className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-nutrition-green transition hover:bg-white-green/60"
        >
          <Settings2 size={16} />
          {t("data:diets.client.manageTemplates")}
        </button>
      </div>

      {dietId ? (
        <>
          <PendingRequests dietId={dietId} clientId={client.id} />
          <DietEditor key={dietId} dietId={dietId} clientId={client.id} searchClientId={client.id} />
        </>
      ) : (
        <p className={`${cardStyle} p-6 text-center text-sm text-text-muted`}>{t("data:diets.client.noDiet")}</p>
      )}
    </div>
  );
};

export default PageClientDiet;
