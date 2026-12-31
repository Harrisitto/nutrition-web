import { useState } from "react";
import { useTranslation } from "react-i18next";
import { CalendarPlus } from "lucide-react";
import { primaryButtonStyle } from "@src/components/styles";
import { dialogSaveKey } from "@src/services/tanstack/queryClient";
import { useFetchDiets } from "@src/services/tanstack/data/diets";
import { useAssignClientDiet } from "@src/services/tanstack/user/diet";
import { useFetchSingleUser } from "@src/services/tanstack/user/profile";
import { useNotification } from "@src/store/slices/notification/hook";
import SelectEditor from "@src/pages/dashboard/planing/@components/table/@components/inputs/default/selectInput";
import ChosenOption from "./chosenOption";
import WeekDietDialog from "./weekDietDialog";

type DietOption = { id: number | null; name: string };

/**
 * Asigna al cliente la dieta que se elige en la lista, o se la quita con «Sin dieta». El botón de debajo crea una con las
 * recetas de la semana
 */
const AssignDietDialog = ({ onClose }: { onClose: () => void }) => {
  const { t } = useTranslation();
  const { data: client, isError: isClientError } = useFetchSingleUser();
  const { data: diets, isError: isDietsError } = useFetchDiets();
  const { mutate: assignDiet, isPending } = useAssignClientDiet({ mutationKey: dialogSaveKey });
  const { addFormSubmitSucess } = useNotification();
  const [isCreating, setIsCreating] = useState(false);

  const isLoaded = !!client && !!diets;
  const options: DietOption[] =
    isLoaded && diets.length > 0
      ? [
          { id: null, name: t("data:diets.client.none") },
          ...diets.map(({ id, name }) => ({ id, name: name || t("data:diets.list.untitled") })),
        ]
      : [];
  const loadingText = isClientError || isDietsError ? "system:messages.error" : "system:messages.loading";

  const handleSave = ({ id }: DietOption) => {
    if (!client || isPending) return;
    // La que ya tiene: no hay nada que guardar
    if (id === client.diet_id) return onClose();
    if (id === null && !window.confirm(t("data:diets.client.confirmRemove"))) return;
    // El aviso de error ya lo da useAssignClientDiet; la ventana sigue abierta para reintentar
    assignDiet(
      { clientId: client.id, dietId: id },
      {
        onSuccess: () => {
          addFormSubmitSucess();
          onClose();
        },
      },
    );
  };

  if (isCreating) return <WeekDietDialog onClose={onClose} />;

  return (
    <SelectEditor<DietOption>
      // La lista solo mira la dieta actual al montarse: otra vez cuando ya se sabe
      key={String(isLoaded)}
      title={t("data:diets.client.assignTitle")}
      options={options}
      initialValue={options.find((option) => option.id === client?.diet_id)}
      getOptionId={(option) => option.id ?? "none"}
      getOptionLabel={(option) => option.name}
      renderOption={(option) => <ChosenOption name={option.name} isChosen={option.id === client?.diet_id} />}
      onSave={handleSave}
      onClose={onClose}
      closeOnSave={false}
      showActions={false}
      emptyText={t(isLoaded ? "data:diets.client.noDiets" : loadingText)}
      listFooter={
        <>
          {options.length > 0 && <p className="text-xs text-text-muted">{t("data:diets.client.assignHelp")}</p>}
          <div
            // En el botón, Enter es pulsarlo: que no llegue a la lista, que asignaría la dieta resaltada
            onKeyDown={(e) => {
              if (e.key === "Enter") e.stopPropagation();
            }}
            className="border-t border-nutrition-green/20 pt-3"
          >
            <button type="button" disabled={isPending} onClick={() => setIsCreating(true)} className={primaryButtonStyle}>
              <CalendarPlus size={16} />
              {t("data:diets.week.button")}
            </button>
          </div>
        </>
      }
    />
  );
};

export default AssignDietDialog;
