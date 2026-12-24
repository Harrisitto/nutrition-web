import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader, Sparkles } from "lucide-react";
import { useEditorRecipeGroups, useEditorRecipeTags } from "@src/services/tanstack/data/editorRecipes";
import { GuessRecipeBadRequestError, InvalidMinConfidenceError, useGuessRecipeProps, type GuessRecipePropsRequest } from "@src/services/tanstack/data/editorTranslate";
import { secondaryButtonStyle, sectionTitleStyle } from "../styles";

const DEFAULT_THRESHOLD = 0.9;

const Chips = ({
  options,
  selected,
  suggested,
  suggestedLabel,
  onChange,
}: {
  options: { id: number; name: string }[];
  selected: number[];
  // Marcados por la última sugerencia (aún sin guardar)
  suggested: number[];
  suggestedLabel: string;
  onChange: (ids: number[]) => void;
}) => (
  <div className="flex flex-wrap gap-2">
    {options.map((option) => {
      const isOn = selected.includes(option.id);
      return (
        <button
          key={option.id}
          type="button"
          aria-pressed={isOn}
          title={isOn && suggested.includes(option.id) ? suggestedLabel : undefined}
          onClick={() => onChange(isOn ? selected.filter((id) => id !== option.id) : [...selected, option.id])}
          className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
            isOn
              ? `border-nutrition-green bg-nutrition-green text-white ${suggested.includes(option.id) ? "ring-2 ring-offset-1 ring-amber-400" : ""}`
              : "border-nutrition-green/30 bg-white text-dark-green hover:bg-white-green/60"
          }`}
        >
          {option.name}
        </button>
      );
    })}
  </div>
);

// Grupos y etiquetas de receta, de los que ya existen (crearlos queda fuera del editor de recetas)
export const GroupsTags = ({
  groupIds,
  tagIds,
  source,
  ingredientNames,
  onChangeGroups,
  onChangeTags,
}: {
  groupIds: number[];
  tagIds: number[];
  // Texto que se envía a la sugerencia; null si ningún idioma tiene nombre
  source: GuessRecipePropsRequest | null;
  // Nombres de los ingredientes de las líneas actuales (incluso sin guardar); se envían como evidencia
  ingredientNames: string[];
  onChangeGroups: (ids: number[]) => void;
  onChangeTags: (ids: number[]) => void;
}) => {
  const { t } = useTranslation();
  const { data: groups } = useEditorRecipeGroups();
  const { data: tags } = useEditorRecipeTags();
  const guess = useGuessRecipeProps();
  const [suggested, setSuggested] = useState<{ groups: number[]; tags: number[] }>({ groups: [], tags: [] });
  const [result, setResult] = useState<{ groups: number; tags: number; threshold: number | null } | null>(null);
  // null = sin tocar: no se envía min_confidence y manda el corte de la función
  const [threshold, setThreshold] = useState<number | null>(null);
  const shownThreshold = threshold ?? DEFAULT_THRESHOLD;
  const thresholdText = `${Math.round(shownThreshold * 100)} %`;

  const onSuggest = () => {
    if (!source) return;
    setResult(null);
    const request = { ...source, ingredients: ingredientNames.slice(0, 50) };
    guess.mutate(threshold === null ? request : { ...request, min_confidence: threshold }, {
      onSuccess: (data) => {
        // Solo ids que existen en las listas cargadas; se une a lo ya marcado sin quitar nada
        const newGroups = [...new Set(data.group_ids)].filter((id) => groups?.some((g) => g.id === id) && !groupIds.includes(id));
        const newTags = [...new Set(data.tag_ids)].filter((id) => tags?.some((g) => g.id === id) && !tagIds.includes(id));
        setSuggested({ groups: newGroups, tags: newTags });
        setResult({ groups: newGroups.length, tags: newTags.length, threshold });
        if (newGroups.length) onChangeGroups([...groupIds, ...newGroups]);
        if (newTags.length) onChangeTags([...tagIds, ...newTags]);
      },
    });
  };

  const suggestedLabel = t("data:databaseEditors.editor.suggestNew");
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onSuggest}
          disabled={!source || guess.isPending}
          title={source ? undefined : t("data:databaseEditors.editor.suggestNoName")}
          className={secondaryButtonStyle}
        >
          {guess.isPending ? <Loader size={16} className="animate-spin" /> : <Sparkles size={16} />}
          {guess.isPending ? t("data:databaseEditors.editor.suggesting") : t("data:databaseEditors.editor.suggest")}
        </button>
        {!source && <span className="text-xs text-text-muted">{t("data:databaseEditors.editor.suggestNoName")}</span>}
        <span className="basis-full text-xs text-text-muted">{t("data:databaseEditors.aiNotice")}</span>
        {result && !guess.isPending && (
          <span role="status" className="text-sm text-text-muted">
            {result.groups || result.tags
              ? t("data:databaseEditors.editor.suggestAdded", { groups: result.groups, tags: result.tags })
              : result.threshold === null
                ? t("data:databaseEditors.editor.suggestNone")
                : t("data:databaseEditors.editor.suggestNoneThreshold", { threshold: `${Math.round(result.threshold * 100)} %` })}
          </span>
        )}
        {guess.error instanceof InvalidMinConfidenceError && !guess.isPending && (
          <span role="alert" className="text-sm text-red-600">
            {t("data:databaseEditors.editor.suggestInvalidThreshold")}
          </span>
        )}
        {guess.error instanceof GuessRecipeBadRequestError && !guess.isPending && (
          <span role="alert" className="text-sm text-red-600">
            {t("data:databaseEditors.editor.suggestBadRequest")}
          </span>
        )}
      </div>
      <div className="max-w-sm space-y-1">
        <label htmlFor="suggest-threshold" className="flex items-center justify-between text-xs font-medium text-dark-green">
          <span>{t("data:databaseEditors.editor.suggestThreshold")}</span>
          <span>{thresholdText}</span>
        </label>
        <input
          id="suggest-threshold"
          type="range"
          min={0.5}
          max={0.95}
          step={0.05}
          value={shownThreshold}
          aria-valuetext={thresholdText}
          aria-describedby="suggest-threshold-help"
          disabled={guess.isPending}
          onChange={(e) => setThreshold(Math.round(Number(e.target.value) * 100) / 100)}
          className="w-full accent-nutrition-green"
        />
        <p id="suggest-threshold-help" className="text-xs text-text-muted">
          {t("data:databaseEditors.editor.suggestThresholdHelp")}
        </p>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h3 className={sectionTitleStyle}>{t("data:databaseEditors.editor.groups")}</h3>
          <Chips options={groups ?? []} selected={groupIds} suggested={suggested.groups} suggestedLabel={suggestedLabel} onChange={onChangeGroups} />
        </div>
        <div>
          <h3 className={sectionTitleStyle}>{t("data:databaseEditors.editor.tags")}</h3>
          <Chips options={tags ?? []} selected={tagIds} suggested={suggested.tags} suggestedLabel={suggestedLabel} onChange={onChangeTags} />
        </div>
      </div>
    </section>
  );
};
