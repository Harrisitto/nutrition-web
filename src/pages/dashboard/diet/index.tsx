import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cardStyle } from "@src/components/styles";
import { useAppSelector } from "@src/store/store";
import { useFetchDiets } from "@src/services/tanstack/data/diets";
import { useFetchNutritionistUsers, useFetchSingleUser } from "@src/services/tanstack/user/profile";
import { DietList } from "./@components/dietList";
import { DietEditor } from "./@components/dietEditor";

// Dietas (plantillas) del nutricionista: lista a la izquierda y, a la derecha, la rejilla comida × recetas
const PageDiets = () => {
  const { t } = useTranslation();
  const diets = useFetchDiets();
  const [chosenId, setChosenId] = useState<number | null>(null);

  // Sin eleccion (o si la elegida ya no existe), la primera de la lista
  const selected = diets.data?.find((diet) => diet.id === chosenId) ?? diets.data?.[0];
  const selectedId = selected?.id ?? null;

  // La busqueda de recetas puntua con un cliente: el seleccionado o, si no hay, el primero
  const selectedUserId = useAppSelector((state) => state.config.selectedUserId);
  const clients = useFetchNutritionistUsers();
  // Un cliente que ha retirado su consentimiento no se puede usar para puntuar (la RPC falla con 42501)
  const selectedClient = useFetchSingleUser();
  const searchClientId = selectedUserId
    ? selectedClient.data && selectedClient.data.is_health_data_hidden !== true
      ? selectedUserId
      : null
    : (clients.data?.[0]?.id ?? null);

  return (
    <div className="m-4 space-y-6">
      <header className="animate-fade-in border-l-4 border-nutrition-green pl-4">
        <h1 className="text-2xl font-bold text-text-title md:text-3xl">{t("data:diets.title")}</h1>
        <p className="mt-1 text-sm leading-relaxed text-text-muted">{t("data:diets.description")}</p>
      </header>

      <div className="grid items-start gap-4 md:grid-cols-[14rem_minmax(0,1fr)]">
        <DietList selectedId={selectedId} onSelect={setChosenId} />
        {selected ? (
          <div className="flex flex-col gap-3">
            <h2 className="text-xl font-semibold text-text-title">
              {selected.name || t("data:diets.list.untitled")}
            </h2>
            <DietEditor key={selected.id} dietId={selected.id} clientId={null} searchClientId={searchClientId} />
          </div>
        ) : (
          <p className={`${cardStyle} p-6 text-center text-sm text-text-muted`}>{t("data:diets.noSelection")}</p>
        )}
      </div>
    </div>
  );
};

export default PageDiets;
