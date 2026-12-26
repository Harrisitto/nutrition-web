import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { ChevronLeft, Loader, Search } from "lucide-react";
import { cardStyle, primaryButtonStyle } from "@src/components/styles";
import { normalizeSearch } from "@src/components/shared/recipes/helpers";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { useNotification } from "@src/store/slices/notification/hook";
import type { ContentLanguage } from "@src/helpers/translatedText";
import { Macros } from "@src/helpers/macros";
import {
  useEditorIngredientDetail,
  useEditorIngredientOptions,
  useEditorIngredients,
  useSaveEditorIngredient,
  useTransitionEditorIngredient,
  type EditorIngredient,
  type EditorIngredientDetail,
} from "@src/services/tanstack/data/editorIngredients";
import { localizedText } from "@src/services/tanstack/data/editorRecipeTypes";
import { actionBarStyle, fieldStyle, secondaryButtonStyle, sectionTitleStyle } from "../styles";
import {
  checkNutrients,
  formKey,
  isRequiredNutrient,
  NUTRIENT_FIELDS,
  nutrientsKey,
  toForm,
  toRpcUnits,
  unitsKey,
  type FormState,
} from "./form";
import { IngredientCatalogDialog, type IngredientCatalogKind } from "./catalogDialog";
import { NameFields, TranslateButton, TranslationStatus } from "../catalog/name";
import { trimText, useLanguageName, useNameTranslation } from "../catalog/useName";
import { contentStatusStyle } from "../catalog/status";
import { Units } from "./units";

type Options = NonNullable<ReturnType<typeof useEditorIngredientOptions>["data"]>;

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error));

// Errores de catalog_ingredients_upsert e ingredient_transition con mensaje propio
const saveErrorMessage = (error: unknown, t: TFunction) => {
  const code = (error as { code?: string } | null)?.code;
  if (code === "23514") return t("data:databaseEditors.ingredients.editor.saveErrors.invalid");
  if (code === "23503") return t("data:databaseEditors.ingredients.editor.saveErrors.inUse");
  if (code === "22023") {
    return t("data:databaseEditors.ingredients.editor.saveErrors.badInput", { message: errorMessage(error) });
  }
  return errorMessage(error);
};

const EditorForm = ({
  ingredient,
  detail,
  ingredients,
  options,
  initial,
  refreshing,
  onSaved,
  goBack,
}: {
  ingredient: EditorIngredient | null;
  detail: EditorIngredientDetail | null;
  ingredients: EditorIngredient[];
  options: Options;
  initial: FormState;
  // Se está volviendo a pedir lo guardado
  refreshing: boolean;
  onSaved: (id: number) => void;
  goBack: () => void;
}) => {
  const { t } = useTranslation();
  const language = useLanguageCode();
  const { add } = useNotification();
  const [form, setForm] = useState<FormState>(initial);
  const [error, setError] = useState<string | null>(null);
  const [lng, setLng] = useState<ContentLanguage>("es");
  // Ventana de unidades o de estados de pesaje
  const [dialog, setDialog] = useState<IngredientCatalogKind | null>(null);
  const [focusUnitId, setFocusUnitId] = useState<number | null>(null);
  const onUnitFocused = useCallback(() => setFocusUnitId(null), []);
  // Se ha intentado guardar con algo incompleto
  const [showMissing, setShowMissing] = useState(false);
  const save = useSaveEditorIngredient();
  const transition = useTransitionEditorIngredient();
  const translation = useNameTranslation({
    name: form.name,
    lng,
    onChange: (name) => setForm((prev) => ({ ...prev, name })),
    onStart: () => setError(null),
  });
  const languageName = useLanguageName();

  const gramUnitId = options.units.find((unit) => unit.symbol === "g")?.id;
  const dirty = formKey(form) !== formKey(initial);
  const nameMissing = translation.missing;

  const { parsed, errors, nutrients } = checkNutrients(form.nutrients, initial.nutrients);
  // Los campos sin rellenar solo se reclaman al intentar guardar
  const shownErrors = (Object.keys(errors) as (keyof typeof errors)[]).filter(
    (key) => errors[key] && (key !== "required" || showMissing),
  );
  const macroKcal =
    parsed.protein === null || parsed.fat === null || parsed.carbs === null
      ? null
      : Math.round(new Macros(parsed.protein, parsed.fat, parsed.carbs).kcal);
  // Fibra, alcohol y polialcoholes pueden explicar la diferencia: solo se avisa
  const kcalDiffers =
    macroKcal !== null &&
    parsed.kcal !== null &&
    Math.abs(parsed.kcal - macroKcal) > 20 &&
    Math.abs(parsed.kcal - macroKcal) > 0.2 * macroKcal;

  // Obligatorio al crear; uno antiguo que no lo tenga puede seguir sin él
  const weighingRequired = !ingredient || ingredient.weighingStateId !== null;
  const weighingMissing = weighingRequired && form.weighingStateId === null;
  const units = toRpcUnits(form.units);

  const spanishName = normalizeSearch(form.name.es?.trim() ?? "");
  const duplicate = spanishName
    ? ingredients.find(
        (other) =>
          other.id !== ingredient?.id &&
          other.status !== "retired" &&
          normalizeSearch(other.name.es?.trim() ?? "") === spanishName,
      )
    : undefined;

  const onSave = () => {
    setError(null);
    if (nameMissing.length || !nutrients || weighingMissing || !units) {
      setShowMissing(true);
      return;
    }
    setShowMissing(false);
    const recalculates =
      ingredient?.status === "published" &&
      (nutrientsKey(form) !== nutrientsKey(initial) || unitsKey(form) !== unitsKey(initial));
    if (recalculates && !window.confirm(t("data:databaseEditors.ingredients.editor.saveRecalculateConfirm"))) return;
    save.mutate(
      {
        id: ingredient?.id ?? null,
        name: trimText(form.name),
        nutrients,
        weighingStateId: form.weighingStateId,
        sourceId: form.sourceId,
        units,
        tagIds: form.tagIds,
      },
      {
        onSuccess: (id) => {
          add({ type: "success", message: "data:databaseEditors.ingredients.editor.saved" });
          onSaved(id);
        },
        onError: (e) => setError(saveErrorMessage(e, t)),
      },
    );
  };

  const changeStatus = (to: "published" | "retired") => {
    if (!ingredient) return;
    setError(null);
    transition.mutate(
      { id: ingredient.id, to },
      {
        onSuccess: () =>
          add({
            type: "success",
            message: `data:databaseEditors.ingredients.editor.${to === "published" ? "publishedOk" : "retiredOk"}`,
          }),
        onError: (e) => setError(saveErrorMessage(e, t)),
      },
    );
  };

  const onPublish = () => {
    if (window.confirm(t("data:databaseEditors.ingredients.editor.publishConfirm"))) changeStatus("published");
  };

  const onRetire = () => {
    const count = detail?.recipeCount ?? 0;
    if (window.confirm(t("data:databaseEditors.ingredients.editor.retireConfirm", { count }))) changeStatus("retired");
  };

  const onAssign = (id: number) => {
    if (dialog === "weighingStates") {
      setForm((prev) => ({ ...prev, weighingStateId: id }));
    } else {
      setForm((prev) => ({
        ...prev,
        units: [...prev.units, { unitId: id, grams: id === gramUnitId ? "1" : "", minScale: "1" }],
      }));
      setFocusUnitId(id);
    }
    setDialog(null);
  };

  const onBack = () => {
    if (dirty && !window.confirm(t("data:databaseEditors.editor.unsavedChanges"))) return;
    goBack();
  };

  const busy = refreshing || save.isPending || transition.isPending || translation.pending;

  return (
    <div className="w-full space-y-4 animate-fade-in">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1 rounded-lg p-2 text-sm font-medium text-nutrition-green transition-colors hover:bg-white-green/60"
      >
        <ChevronLeft size={18} />
        {t("data:databaseEditors.ingredients.backToList")}
      </button>

      <div className={`${cardStyle} space-y-4 p-5`}>
        <NameFields name={form.name} lng={lng} onLng={setLng} onChange={(name) => setForm((prev) => ({ ...prev, name }))}>
          <div className="flex flex-wrap items-center gap-2">
            {ingredient ? (
              <>
                <span className="text-xs text-text-muted">
                  {t("data:databaseEditors.ingredients.id")} {ingredient.id}
                </span>
                <span className={contentStatusStyle[ingredient.status]}>
                  {t(`data:databaseEditors.ingredients.status.${ingredient.status}`)}
                </span>
              </>
            ) : (
              <span className="text-sm font-semibold text-text-title">{t("data:databaseEditors.ingredients.editor.newTitle")}</span>
            )}
          </div>
        </NameFields>
        {duplicate && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {t("data:databaseEditors.ingredients.editor.duplicateName", {
              name: localizedText(duplicate.name, language),
              id: duplicate.id,
            })}
          </p>
        )}

        <section className="space-y-2">
          <h3 className={sectionTitleStyle}>{t("data:databaseEditors.ingredients.editor.nutrientsTitle")}</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {NUTRIENT_FIELDS.map((field) => (
              <div key={field} className="space-y-1">
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-text-title">
                    {t(`data:databaseEditors.ingredients.editor.fields.${field}`)}
                    {!isRequiredNutrient(field) && (
                      <span className="font-normal text-text-muted"> {t("data:databaseEditors.ingredients.editor.optional")}</span>
                    )}
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={form.nutrients[field]}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, nutrients: { ...prev.nutrients, [field]: e.target.value } }))
                    }
                    className={`${fieldStyle} w-full tabular-nums`}
                  />
                </label>
                {field === "kcal" && macroKcal !== null && (
                  <p className="text-xs text-text-muted">
                    {t("data:databaseEditors.ingredients.editor.kcalCalculated", { kcal: macroKcal })}
                  </p>
                )}
              </div>
            ))}
          </div>
          {shownErrors.map((key) => (
            <p key={key} role="alert" className="text-sm text-amber-800">
              {t(`data:databaseEditors.ingredients.editor.errors.${key}`)}
            </p>
          ))}
          {kcalDiffers && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {t("data:databaseEditors.ingredients.editor.kcalDiffers")}
            </p>
          )}
        </section>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="block space-y-1">
              <span className="text-sm font-medium text-text-title">
                {t("data:databaseEditors.ingredients.editor.weighingState")}
              </span>
              <select
                value={form.weighingStateId ?? ""}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, weighingStateId: e.target.value ? Number(e.target.value) : null }))
                }
                className={`${fieldStyle} w-full`}
              >
                <option value="" disabled={weighingRequired}>
                  {t("data:databaseEditors.ingredients.editor.weighingStateChoose")}
                </option>
                {options.weighingStates
                  .filter((state) => state.status === "published" || state.id === form.weighingStateId)
                  .map((state) => (
                    <option key={state.id} value={state.id}>
                      {state.name}
                      {state.status === "retired" &&
                        ` ${t("data:databaseEditors.catalog.weighingStates.retiredSuffix")}`}
                    </option>
                  ))}
              </select>
            </label>
            <button type="button" onClick={() => setDialog("weighingStates")} className={secondaryButtonStyle}>
              <Search size={16} />
              {t("data:databaseEditors.catalog.weighingStates.manage")}
            </button>
          </div>
          {options.sources.length > 0 && (
            <label className="block space-y-1">
              <span className="text-sm font-medium text-text-title">{t("data:databaseEditors.ingredients.editor.source")}</span>
              <select
                value={form.sourceId ?? ""}
                onChange={(e) => setForm((prev) => ({ ...prev, sourceId: e.target.value ? Number(e.target.value) : null }))}
                className={`${fieldStyle} w-full`}
              >
                <option value="">{t("data:databaseEditors.ingredients.editor.sourceNone")}</option>
                {options.sources.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        {showMissing && weighingMissing && (
          <p role="alert" className="text-sm text-amber-800">
            {t("data:databaseEditors.ingredients.editor.weighingStateRequired")}
          </p>
        )}

        <Units
          rows={form.units}
          options={options.units}
          gramUnitId={gramUnitId}
          onChange={(rows) => setForm((prev) => ({ ...prev, units: rows }))}
          onManage={() => setDialog("units")}
          focusUnitId={focusUnitId}
          onFocused={onUnitFocused}
        />
        {showMissing && !units && (
          <p role="alert" className="text-sm text-amber-800">
            {t("data:databaseEditors.ingredients.editor.unitsInvalid")}
          </p>
        )}

        <section className="space-y-2">
          <h3 className={sectionTitleStyle}>{t("data:databaseEditors.ingredients.editor.tagsTitle")}</h3>
          <p className="text-xs text-text-muted">{t("data:databaseEditors.ingredients.editor.tagsHelp")}</p>
          <div className="flex flex-wrap gap-2">
            {options.tags.map((tag) => {
              const isOn = form.tagIds.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  aria-pressed={isOn}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      tagIds: isOn ? prev.tagIds.filter((id) => id !== tag.id) : [...prev.tagIds, tag.id],
                    }))
                  }
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    isOn
                      ? "border-nutrition-green bg-nutrition-green text-white"
                      : "border-nutrition-green/30 bg-white text-dark-green hover:bg-white-green/60"
                  }`}
                >
                  {tag.name}
                </button>
              );
            })}
          </div>
        </section>
      </div>

      <div className={`${actionBarStyle} space-y-3 p-4`}>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {t("data:databaseEditors.editor.error", { message: error })}
          </p>
        )}
        {showMissing && (nameMissing.length > 0 || !nutrients || weighingMissing || !units) && (
          <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {t("data:databaseEditors.ingredients.editor.cannotSave")}{" "}
            {nameMissing.length > 0 &&
              t("data:databaseEditors.ingredients.editor.missingName", { languages: nameMissing.map(languageName).join(", ") })}
          </p>
        )}
        <TranslationStatus translation={translation} />
        <div className="flex flex-wrap justify-end gap-2">
          <TranslateButton translation={translation} disabled={busy} />
          {(ingredient?.status === "draft" || ingredient?.status === "retired") && (
            <button type="button" onClick={onPublish} disabled={busy || dirty} className={secondaryButtonStyle}>
              {t("data:databaseEditors.ingredients.editor.publish")}
            </button>
          )}
          {ingredient?.status === "published" && (
            <button type="button" onClick={onRetire} disabled={busy || dirty} className={secondaryButtonStyle}>
              {t("data:databaseEditors.ingredients.editor.retire")}
            </button>
          )}
          <button type="button" onClick={onSave} disabled={busy || !dirty} className={primaryButtonStyle}>
            {save.isPending
              ? t("data:databaseEditors.ingredients.editor.saving")
              : t("data:databaseEditors.ingredients.editor.save")}
          </button>
        </div>
      </div>

      {dialog && (
        <IngredientCatalogDialog
          kind={dialog}
          assignedIds={
            dialog === "units"
              ? form.units.map((unit) => unit.unitId)
              : form.weighingStateId === null
                ? []
                : [form.weighingStateId]
          }
          onAssign={onAssign}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
};

// Editor de un ingrediente (ingredientId) o de uno nuevo (null). Espera a la lista (nombres repetidos), a sus
// unidades y etiquetas y a las opciones
export const IngredientEditor = ({
  ingredientId,
  onSaved,
  goBack,
}: {
  ingredientId: number | null;
  onSaved: (id: number) => void;
  goBack: () => void;
}) => {
  const { t } = useTranslation();
  const list = useEditorIngredients();
  const detail = useEditorIngredientDetail(ingredientId);
  const options = useEditorIngredientOptions();
  const ingredient = list.data?.find((item) => item.id === ingredientId) ?? null;
  // No vale la copia en caché de una visita anterior
  const detailData = ingredientId !== null && detail.isFetchedAfterMount ? (detail.data ?? null) : null;

  if (!list.data || !options.data || (ingredientId !== null && (!ingredient || !detailData))) {
    // Un ingrediente recién creado no está en la lista hasta que se vuelve a pedir
    return list.isFetching || options.isFetching || detail.isFetching ? (
      <div className="flex items-center justify-center p-8 text-nutrition-green">
        <Loader className="animate-spin" />
      </div>
    ) : (
      <div className="space-y-2">
        <p className="text-sm text-red-700" role="alert">
          {t("data:databaseEditors.ingredients.loadError")}
        </p>
        <button type="button" onClick={goBack} aria-label={t("system:a11y.back")} className={secondaryButtonStyle}>
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
      </div>
    );
  }

  const initial = toForm(ingredient, detailData, options.data.units.find((unit) => unit.symbol === "g")?.id);

  // La key remonta el formulario con lo guardado cuando cambia el ingrediente o su estado
  return (
    <EditorForm
      key={ingredient ? `${ingredient.id}-${ingredient.status}-${formKey(initial)}` : "new"}
      ingredient={ingredient}
      detail={detailData}
      ingredients={list.data}
      options={options.data}
      initial={initial}
      refreshing={ingredientId !== null && (list.isFetching || detail.isFetching)}
      onSaved={onSaved}
      goBack={goBack}
    />
  );
};
