import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Check, Loader, X } from "lucide-react";
import type { TypeFit } from "@src/services/tanstack/data/editorRecipes";
import { sectionTitleStyle } from "../styles";

type RecipeTypeInfo = { id: number; name: string; hc: number; prot: number; fat: number; kcal: number; status: string };

const round = (value: number) => Math.round(value);

// Macros con un decimal: redondeados a entero, 12,1 g de grasa se leía «12» y parecía caber en un margen que acaba en 12
const oneDecimal = (value: number, language: string) =>
  value.toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

const MacroCell = ({ value, target, fits }: { value: number; target: number; fits: boolean }) => {
  const { i18n } = useTranslation();
  return (
    <td className={`whitespace-nowrap px-2 py-1.5 text-right tabular-nums ${fits ? "text-dark-green" : "text-red-600"}`}>
      <span className="inline-flex items-center gap-1">
        {fits ? <Check size={12} aria-hidden /> : <X size={12} aria-hidden />}
        {oneDecimal(value, i18n.language)}
        <span className="text-[11px] text-text-muted">/ {target}</span>
      </span>
    </td>
  );
};

// Tabla por tipos (scale_draft_recipe_by_type): en cada tipo, lo que da la receta escalada frente al objetivo, macro
// a macro, y los gramos de cada alimento, con una columna por alimento en el orden de las líneas para comparar un
// alimento entre tipos. Lo calcula la base con la misma regla que la planificación
export const TypesTable = ({
  fits,
  loading,
  types,
  columns,
}: {
  fits: TypeFit[] | undefined;
  loading: boolean;
  types: RecipeTypeInfo[];
  // Alimentos de la receta en el orden de las líneas
  columns: { id: number; name: string }[];
}) => {
  const { t } = useTranslation();
  const [onlyFits, setOnlyFits] = useState(true);
  const typeById = new Map(types.map((type) => [type.id, type]));
  const rows = (fits ?? [])
    .filter((row) => typeById.has(row.type_id) && (!onlyFits || row.fits))
    .sort((a, b) => (typeById.get(a.type_id)?.name ?? "").localeCompare(typeById.get(b.type_id)?.name ?? ""));
  const fitCount = (fits ?? []).filter((row) => row.fits).length;

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className={`${sectionTitleStyle} mb-0`}>{t("data:databaseEditors.editor.types.title")}</h3>
        <div className="flex items-center gap-3 text-sm text-text-muted">
          {loading && <Loader size={16} className="animate-spin text-nutrition-green" />}
          {fits && (
            <span className={fitCount ? "text-dark-green" : "text-red-600"}>
              {t("data:databaseEditors.editor.types.fitsCount", { count: fitCount, total: fits.length })}
            </span>
          )}
          <label className="inline-flex items-center gap-1">
            <input type="checkbox" checked={onlyFits} onChange={(e) => setOnlyFits(e.target.checked)} />
            {t("data:databaseEditors.editor.types.onlyFits")}
          </label>
        </div>
      </div>
      {!fits ? (
        <p className="text-sm text-text-muted">{t("data:databaseEditors.editor.types.empty")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-white text-left align-bottom text-xs font-semibold uppercase text-text-muted">
              <tr>
                <th rowSpan={2} className="sticky left-0 bg-white px-2 py-1.5">
                  {t("data:databaseEditors.editor.types.type")}
                </th>
                <th rowSpan={2} className="px-2 py-1.5 text-right">{t("data:databaseEditors.editor.types.carbs")}</th>
                <th rowSpan={2} className="px-2 py-1.5 text-right">{t("data:databaseEditors.editor.types.protein")}</th>
                <th rowSpan={2} className="px-2 py-1.5 text-right">{t("data:databaseEditors.editor.types.fat")}</th>
                <th rowSpan={2} className="px-2 py-1.5 text-right">{t("data:databaseEditors.editor.types.kcal")}</th>
                {columns.length > 0 && (
                  <th colSpan={columns.length} className="border-l border-nutrition-green/10 px-2 pb-0.5 pt-1.5 text-center">
                    {t("data:databaseEditors.editor.types.grams")}
                  </th>
                )}
              </tr>
              <tr>
                {columns.map((column, index) => (
                  <th
                    key={column.id}
                    title={column.name}
                    className={`min-w-14 max-w-24 px-2 pb-1.5 text-right text-[11px] font-medium normal-case leading-tight text-text-body ${index === 0 ? "border-l border-nutrition-green/10" : ""}`}
                  >
                    <span className="line-clamp-2 break-words">{column.name}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const type = typeById.get(row.type_id)!;
                const gramsById = new Map(row.ingredients.map((line) => [line.ingredient_id, line]));
                // Fondo opaco en la columna fija del tipo, para que no se vea lo que pasa por debajo al desplazar
                const rowBackground = row.fits ? "bg-white" : "bg-red-50";
                return (
                  <tr key={row.type_id} className={`border-t border-nutrition-green/10 ${rowBackground}`}>
                    <td className={`sticky left-0 whitespace-nowrap px-2 py-1.5 font-medium text-text-title ${rowBackground}`}>
                      {type.name}
                      {(type.status === "draft" || type.status === "retired") && ` ${t(`data:databaseEditors.types.suffix.${type.status}`)}`}
                    </td>
                    <MacroCell value={row.carbs} target={type.hc} fits={row.fits_carbs} />
                    <MacroCell value={row.protein} target={type.prot} fits={row.fits_protein} />
                    <MacroCell value={row.fat} target={type.fat} fits={row.fits_fat} />
                    <td className="whitespace-nowrap px-2 py-1.5 text-right tabular-nums text-text-muted">
                      {round(row.kcal)} <span className="text-[11px]">/ {type.kcal}</span>
                    </td>
                    {columns.map((column, index) => {
                      const line = gramsById.get(column.id);
                      // Fija o «al gusto»: no la mueve el cálculo
                      return (
                        <td
                          key={column.id}
                          title={line && !line.scaled ? t("data:databaseEditors.editor.types.notScaled") : undefined}
                          className={`whitespace-nowrap px-2 py-1.5 text-right text-xs tabular-nums ${line?.scaled ? "text-text-body" : "text-text-muted"} ${index === 0 ? "border-l border-nutrition-green/10" : ""}`}
                        >
                          {line ? `${round(line.grams)} g` : "–"}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
