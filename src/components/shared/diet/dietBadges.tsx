import { useTranslation } from "react-i18next";
import { Salad } from "lucide-react";

const badgeStyle =
  "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold leading-none";

/**
 * Tipo de una comida segun la dieta del cliente (diet_fit de scored_search_recipe_types_for_client):
 * true = alguna receta de la dieta encaja (el recomendador elegira entre ellas); false = ninguna (recomendara
 * como sin dieta); null/undefined = la dieta no limita esa comida, no se pinta nada
 */
export const DietFitBadge = ({ fit }: { fit?: boolean | null }) => {
  const { t } = useTranslation();
  if (fit === null || fit === undefined) return null;

  return fit ? (
    <span
      className={`${badgeStyle} bg-nutrition-green/15 text-nutrition-green`}
      title={t("data:dashboardTable.dietFit.yesHint")}
    >
      <Salad size={11} />
      {t("data:dashboardTable.dietFit.yes")}
    </span>
  ) : (
    <span
      className={`${badgeStyle} bg-gray-blue-100 text-text-muted`}
      title={t("data:dashboardTable.dietFit.noHint")}
    >
      {t("data:dashboardTable.dietFit.no")}
    </span>
  );
};

/** Receta que esta en la dieta del cliente para esa comida (aprobada): el recomendador elige entre estas */
export const InDietBadge = () => {
  const { t } = useTranslation();
  return (
    <span
      className={`${badgeStyle} self-start bg-nutrition-green/15 text-nutrition-green`}
      title={t("data:dashboardTable.inDietHint")}
    >
      <Salad size={11} />
      {t("data:dashboardTable.inDiet")}
    </span>
  );
};
