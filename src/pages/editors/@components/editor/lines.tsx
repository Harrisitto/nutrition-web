import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus, Trash2 } from "lucide-react";
import { deleteButtonStyle } from "@src/components/styles";
import { UnitSelect } from "@src/components/shared/recipes/@components/ingredients";
import { normalizeSearch } from "@src/components/shared/recipes/helpers";
import {
  GRAMS_UNIT_ID,
  type CustomIngredient,
} from "@src/services/tanstack/data/ingredients";
import { minAboveMax, type EditorLine, type EditorLineMode } from "@src/services/tanstack/data/editorRecipes";
import { fieldStyle, sectionTitleStyle, smallFieldStyle } from "../styles";

// Sin límite el buscador renderizaría cientos de filas a cada tecla
const MAX_RESULTS = 30;
const MODES: EditorLineMode[] = ["scale", "fixed", "toTaste"];

const LineRow = ({
  line,
  ingredient,
  onChange,
  onRemove,
}: {
  line: EditorLine;
  ingredient?: CustomIngredient;
  onChange: (line: EditorLine) => void;
  onRemove: () => void;
}) => {
  const { t } = useTranslation();
  const scales = line.mode === "scale";
  // Se avisa en la línea antes de guardar; la base lo rechazaría
  const badLimits = minAboveMax(line);
  const limitStyle = `${smallFieldStyle} w-20 text-right tabular-nums${badLimits ? " border-red-500 text-red-700" : ""}`;
  return (
    // scroll-mb: al pasar de campo con el teclado, la línea queda por encima de la barra fija de guardar
    <li className="flex scroll-mb-32 flex-wrap items-center gap-2 py-2">
      <span className="min-w-40 flex-1 truncate text-sm font-medium text-text-title">
        {ingredient?.name ?? `#${line.ingredientId}`}
      </span>
      <input
        type="text"
        inputMode="decimal"
        value={line.amount}
        onChange={(e) => onChange({ ...line, amount: e.target.value })}
        aria-label={t("data:databaseEditors.editor.lines.amount")}
        className={`${smallFieldStyle} w-20 text-right tabular-nums`}
      />
      <UnitSelect ingredient={ingredient} unitId={line.unitId} onChange={(unitId) => onChange({ ...line, unitId })} />
      <select
        value={line.mode}
        onChange={(e) => {
          const mode = e.target.value as EditorLineMode;
          // Los límites solo valen en las líneas que escalan (la base lo exige)
          onChange(mode === "scale" ? { ...line, mode } : { ...line, mode, minGrams: "", maxGrams: "" });
        }}
        aria-label={t("data:databaseEditors.editor.lines.mode")}
        className={`${smallFieldStyle} w-24`}
      >
        {MODES.map((mode) => (
          <option key={mode} value={mode}>
            {t(`data:databaseEditors.editor.lines.modes.${mode}`)}
          </option>
        ))}
      </select>
      <input
        type="text"
        inputMode="decimal"
        value={line.minGrams}
        disabled={!scales}
        onChange={(e) => onChange({ ...line, minGrams: e.target.value })}
        placeholder={t("data:databaseEditors.editor.lines.min")}
        aria-label={t("data:databaseEditors.editor.lines.min")}
        aria-invalid={badLimits}
        className={limitStyle}
      />
      <input
        type="text"
        inputMode="decimal"
        value={line.maxGrams}
        disabled={!scales}
        onChange={(e) => onChange({ ...line, maxGrams: e.target.value })}
        placeholder={t("data:databaseEditors.editor.lines.max")}
        aria-label={t("data:databaseEditors.editor.lines.max")}
        aria-invalid={badLimits}
        className={limitStyle}
      />
      <button
        type="button"
        onClick={onRemove}
        aria-label={t("data:databaseEditors.editor.lines.remove")}
        className={deleteButtonStyle}
      >
        <Trash2 size={16} />
      </button>
      {badLimits && <p className="w-full text-right text-xs text-red-600">{t("data:databaseEditors.editor.lines.minAboveMax")}</p>}
    </li>
  );
};

// Alimentos de la receta: cantidad en una unidad del alimento, si escala, es fija o va «al gusto», y límites en
// gramos para las que escalan. El buscador añade alimentos del catálogo (catalog_ingredients)
export const EditorLines = ({
  lines,
  onChange,
  catalog,
  invalid,
}: {
  lines: EditorLine[];
  onChange: (lines: EditorLine[]) => void;
  catalog: CustomIngredient[];
  invalid: boolean;
}) => {
  const { t } = useTranslation();
  const [searchStr, setSearchStr] = useState("");
  const byId = useMemo(() => new Map(catalog.map((ingredient) => [ingredient.id, ingredient])), [catalog]);
  const addedIds = useMemo(() => new Set(lines.map((line) => line.ingredientId)), [lines]);

  const results = useMemo(() => {
    const search = normalizeSearch(searchStr.trim());
    if (!search) return [];
    return catalog
      .filter((ingredient) => normalizeSearch(ingredient.name ?? "").includes(search))
      .slice(0, MAX_RESULTS);
  }, [catalog, searchStr]);

  const addIngredient = (ingredient: CustomIngredient) => {
    // Nueva línea en gramos (100 g), escala; la unidad se puede cambiar después
    const unitId = ingredient.units.some((unit) => unit.unit_id === GRAMS_UNIT_ID)
      ? GRAMS_UNIT_ID
      : (ingredient.units[0]?.unit_id ?? GRAMS_UNIT_ID);
    onChange([
      ...lines,
      {
        ingredientId: ingredient.id,
        amount: unitId === GRAMS_UNIT_ID ? "100" : "1",
        unitId,
        mode: "scale",
        scaleFactor: 1,
        minGrams: "",
        maxGrams: "",
      },
    ]);
    setSearchStr("");
  };

  return (
    <section>
      <h3 className={sectionTitleStyle}>{t("data:databaseEditors.editor.lines.title")}</h3>
      {lines.length ? (
        <ul className="divide-y divide-nutrition-green/10">
          {lines.map((line, index) => (
            <LineRow
              key={line.ingredientId}
              line={line}
              ingredient={byId.get(line.ingredientId)}
              onChange={(changed) => onChange(lines.map((other, i) => (i === index ? changed : other)))}
              onRemove={() => onChange(lines.filter((_, i) => i !== index))}
            />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-text-muted">{t("data:databaseEditors.editor.lines.empty")}</p>
      )}
      {invalid && <p className="mt-2 text-sm text-red-600">{t("data:databaseEditors.editor.lines.invalid")}</p>}

      <div className="relative mt-3">
        <input
          type="text"
          value={searchStr}
          onChange={(e) => setSearchStr(e.target.value)}
          placeholder={t("data:databaseEditors.editor.lines.search")}
          className={`${fieldStyle} w-full`}
        />
        {searchStr.trim() && (
          <ul className="absolute z-10 mt-1 max-h-72 w-full overflow-y-auto rounded-lg border border-nutrition-green/20 bg-white shadow-lg">
            {!results.length && (
              <li className="p-2 text-center text-xs text-text-muted">{t("data:databaseEditors.editor.lines.noResults")}</li>
            )}
            {results.map((ingredient) => (
              <li key={ingredient.id}>
                <button
                  type="button"
                  disabled={addedIds.has(ingredient.id) || !ingredient.units.length}
                  onClick={() => addIngredient(ingredient)}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm text-dark-green transition-colors hover:bg-nutrition-green/15 disabled:cursor-default disabled:opacity-50"
                >
                  <span className="truncate">{ingredient.name}</span>
                  <span className="shrink-0 text-[11px] text-text-muted">
                    {Math.round(ingredient.kcal ?? 0)} {t("data:macronutrients.kcal")} ·{" "}
                    {t("data:macronutrients.shortCarbs")} {ingredient.hc ?? 0} · {t("data:macronutrients.shortProtein")}{" "}
                    {ingredient.prot ?? 0} · {t("data:macronutrients.shortFats")} {ingredient.fat ?? 0} (100 g)
                  </span>
                  {!addedIds.has(ingredient.id) && <Plus className="size-4 shrink-0 text-nutrition-green" aria-hidden />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};
