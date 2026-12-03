import { useTranslation } from "react-i18next";
import { useFetchDiets } from "@src/services/tanstack/data/diets";
import { useAssignClientDiet } from "@src/services/tanstack/user/diet";

type Props = {
  clientId: string;
  dietId: number | null;
  id?: string;
  className?: string;
};

/**
 * Dieta asignada a un cliente (nutri_clients.diet_id). Al elegir una, la base de datos le copia las recetas de
 * la plantilla si aun no tiene filas de ella; «Sin dieta» la quita (pide confirmacion). Lo usan la ficha de
 * dieta del cliente y la cabecera del planing
 */
export const ClientDietSelect = ({ clientId, dietId, id, className }: Props) => {
  const { t } = useTranslation();
  const diets = useFetchDiets();
  const assign = useAssignClientDiet();

  const onChange = (value: string) => {
    const next = value ? Number(value) : null;
    if (next === null && !window.confirm(t("data:diets.client.confirmRemove"))) return;
    assign.mutate({ clientId, dietId: next });
  };

  return (
    <select
      id={id}
      value={dietId ?? ""}
      disabled={assign.isPending || diets.isLoading}
      onChange={(e) => onChange(e.target.value)}
      className={className}
    >
      <option value="">{t("data:diets.client.none")}</option>
      {diets.data?.map((diet) => (
        <option key={diet.id} value={diet.id}>
          {diet.name || t("data:diets.list.untitled")}
        </option>
      ))}
    </select>
  );
};
