import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react";
import { useFetchMealRecipe } from "@src/services/tanstack/data/recipes";
import type { Macros } from "@src/helpers/macros";
import MealMacrosLine, { type MealMacrosLineProps } from "./macrosLine";
import MealTotals from "./mealTotals";

interface RecipeSheetProps {
  /** null: comida sin receta */
  recipeId: number | null;
  title: string;
  /** Debajo del título: si el cliente puede cambiarla... */
  hint?: string;
  macros?: MealMacrosLineProps["macros"];
  /** Objetivo del tipo: con él, debajo de los macros puede salir la diferencia */
  target?: Macros;
  showDifference?: boolean;
  /** Las cantidades, entre los macros y la preparación */
  children?: ReactNode;
}

/** Ficha de una receta: foto, macros, cantidades y preparación */
const RecipeSheet = ({
  recipeId,
  title,
  hint,
  macros,
  target,
  showDifference,
  children,
}: RecipeSheetProps) => {
  const { t } = useTranslation();
  const { data: info, isLoading } = useFetchMealRecipe({ recipeId });
  const [showSteps, setShowSteps] = useState(false);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex gap-4">
          {info?.url && (
            <img
              src={info.url}
              alt={info.name ?? ""}
              className="size-28 shrink-0 rounded-lg object-cover"
            />
          )}
          <div className="min-w-0 space-y-2">
            <div>
              <p className="text-sm font-bold text-dark-green">{title}</p>
              <p className="text-[11px] text-text-muted">
                {t("data:dashboardTable.amountsCard.title")}
              </p>
            </div>
            {macros &&
              (target ? (
                <MealTotals total={macros} target={target} showDifference={showDifference} />
              ) : (
                <MealMacrosLine macros={macros} />
              ))}
            {!!hint && <p className="text-xs text-text-muted">{hint}</p>}
          </div>
        </div>
        {children}
      </div>

      {recipeId !== null && (isLoading || !!info?.description) && (
        <section className="space-y-1">
          {/* Plegada hasta que se pulsa; vuelve a plegarse con cada receta (la ficha se monta con su key) */}
          <button
            type="button"
            aria-expanded={showSteps}
            // El foco se queda donde estaba (el buscador): las flechas y Enter siguen funcionando
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setShowSteps((prev) => !prev)}
            className="flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-nutrition-green"
          >
            <ChevronRight
              className={`size-3.5 transition-transform ${showSteps ? "rotate-90" : ""}`}
              aria-hidden
            />
            {t("data:dashboardTable.recipePicker.steps")}
          </button>
          {showSteps && (
            <p className="whitespace-pre-line text-xs leading-relaxed text-text-body">
              {isLoading ? t("system:messages.loading") : info?.description}
            </p>
          )}
        </section>
      )}
    </div>
  );
};

export default RecipeSheet;
