import { useTranslation } from "react-i18next";
import { isRequiredNutrient, NUTRIENT_FIELDS, type FormState, type NutrientField } from "./form";

// Van dentro de la fila anterior: «de las cuales saturadas»
const SUB_FIELDS: readonly NutrientField[] = ["fat_saturated", "sugars"];

/**
 * Nutrientes por 100 g con el aspecto y el orden de la tabla de un envase, para copiarla fila a fila. `notes`: aviso
 * debajo del nombre de un nutriente
 */
export const NutritionLabel = ({
  values,
  notes,
  onChange,
}: {
  values: FormState["nutrients"];
  notes: Partial<Record<NutrientField, string | false>>;
  onChange: (field: NutrientField, value: string) => void;
}) => {
  const { t } = useTranslation();

  return (
    <section className="text-white">
      <h3 className="relative z-10 -mb-1 ml-4 inline-block rounded-t-xl border-4 border-b-0 border-dark-green bg-nutrition-green px-4 pt-1 text-lg font-extrabold uppercase tracking-wide">
        {t("data:databaseEditors.ingredients.editor.nutrientsTitle")}
      </h3>
      <div className="overflow-hidden rounded-2xl border-4 border-dark-green bg-nutrition-green text-sm">
        <div className="grid grid-cols-[1fr_8rem]">
          <span className="px-4 py-2">{t("data:databaseEditors.ingredients.editor.averagePer")}</span>
          <span className="border-l-2 border-dark-green py-2 text-center font-bold">100 g</span>
        </div>
        {NUTRIENT_FIELDS.map((field) => {
          const isSub = SUB_FIELDS.includes(field);
          const note = notes[field];
          return (
            <label
              key={field}
              className={`grid cursor-text grid-cols-[1fr_8rem] focus-within:bg-white/10 ${
                isSub ? "border-t border-dark-green/50" : "border-t-2 border-dark-green"
              }`}
            >
              <span className={`self-center px-4 py-1.5 ${isSub ? "pl-8" : "font-bold"}`}>
                {t(`data:databaseEditors.ingredients.editor.fields.${field}`)}
                {note && <span className="block text-xs font-normal text-white/90">{note}</span>}
              </span>
              <span className="flex items-center gap-2 border-l-2 border-dark-green px-2 py-1.5">
                <input
                  type="text"
                  inputMode="decimal"
                  value={values[field]}
                  onChange={(e) => onChange(field, e.target.value)}
                  placeholder={isRequiredNutrient(field) ? undefined : t("data:databaseEditors.ingredients.editor.noData")}
                  className="w-full min-w-0 rounded-md bg-white px-2 py-1 text-right text-base font-bold tabular-nums text-dark-green outline-none placeholder:text-xs placeholder:font-normal placeholder:text-text-muted focus:ring-2 focus:ring-white/60"
                />
                <span className="w-7 shrink-0 font-bold">{field === "kcal" ? "kcal" : "g"}</span>
              </span>
            </label>
          );
        })}
      </div>
    </section>
  );
};
