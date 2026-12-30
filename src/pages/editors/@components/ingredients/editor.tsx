import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { ChevronLeft, Loader } from "lucide-react";
import { cardStyle, primaryButtonStyle } from "@src/components/styles";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { useNotification } from "@src/store/slices/notification/hook";
import { ChipsInput } from "@src/components/shared/chips/formInput";
import useForm from "@src/hooks/form";
import { trimText, type ContentLanguage } from "@src/helpers/translatedText";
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
import { fieldStyle, secondaryButtonStyle, sectionTitleStyle } from "../styles";
import {
  checkKcal,
  checkNutrients,
  formKey,
  newUnitRow,
  nutrientsKey,
  toDefinition,
  toForm,
  toFormState,
  toRpcUnits,
  unitsKey,
  type FormState,
} from "./form";
import { IngredientCatalogDialog, type IngredientCatalogKind } from "./catalogDialog";
import { NameFields, TranslateButton, TranslationStatus } from "../catalog/name";
import { useLanguageName, useNameTranslation } from "../catalog/useName";
import { CatalogOptions } from "../catalog/options";
import { findSameName } from "../catalog/sameName";
import { errorMessage } from "../errorMessage";
import { contentStatusStyle } from "../catalog/status";
import { findSimilarIngredients, sourceIncludesFiber, weighingStateMismatch } from "./nameChecks";
import { NutritionLabel } from "./nutritionLabel";
import { SimilarIngredients } from "./similar";
import { Units } from "./units";

// Listas que se pueden ampliar desde el formulario
const CATALOGS: IngredientCatalogKind[] = ["weighingStates", "sources", "units"];

type Options = NonNullable<ReturnType<typeof useEditorIngredientOptions>["data"]>;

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
  const [definition] = useState(() => toDefinition(initial));
  const { form, derivedState: values } = useForm({ ...definition, calculateDerivedState: toFormState });
  const [error, setError] = useState<string | null>(null);
  const [lng, setLng] = useState<ContentLanguage>("es");
  // Ventana de unidades, de estados de pesaje o de fuentes
  const [dialog, setDialog] = useState<IngredientCatalogKind | null>(null);
  const [focusUnitId, setFocusUnitId] = useState<number | null>(null);
  const onUnitFocused = useCallback(() => setFocusUnitId(null), []);
  // Se ha intentado guardar con algo incompleto
  const [showMissing, setShowMissing] = useState(false);
  const save = useSaveEditorIngredient();
  const transition = useTransitionEditorIngredient();
  const translation = useNameTranslation({
    name: values.name,
    lng,
    onChange: (name) => form.requestUpdate("name", name),
    onStart: () => setError(null),
  });
  const languageName = useLanguageName();

  const dirty = formKey(values) !== formKey(initial);
  const nameMissing = translation.missing;

  const { parsed, errors, nutrients } = checkNutrients(values.nutrients, initial.nutrients);
  // Los campos sin rellenar solo se reclaman al intentar guardar
  const shownErrors = (Object.keys(errors) as (keyof typeof errors)[]).filter(
    (key) => errors[key] && (key !== "required" || showMissing),
  );
  const macroKcal = checkKcal(parsed);

  // El estado de pesaje y la fuente son obligatorios al crear; uno antiguo que no los tenga puede seguir sin ellos
  const weighingRequired = !ingredient || ingredient.weighingStateId !== null;
  const weighingMissing = weighingRequired && values.weighingStateId === null;
  const sourceRequired = !ingredient || ingredient.sourceId !== null;
  const sourceMissing = sourceRequired && values.sourceId === null;
  const units = toRpcUnits(values.units);

  const duplicate = findSameName(ingredients, ingredient?.id ?? null, values.name.es, (other) => other.name.es);
  // En uno que ya existe, solo si se le cambia el nombre
  const similar =
    values.name.es?.trim() === initial.name.es?.trim()
      ? []
      : findSimilarIngredients(ingredients, ingredient?.id ?? null, values.name.es);
  const weighingState = options.weighingStates.find((state) => state.id === values.weighingStateId);
  const stateMismatch = weighingStateMismatch(values.name.es, weighingState?.fullName.es);
  const fiberIncluded = sourceIncludesFiber(options.sources.find((source) => source.id === values.sourceId)?.name);
  const incomplete = nameMissing.length > 0 || !nutrients || weighingMissing || sourceMissing || !units;
  const canPublish = !ingredient || ingredient.status === "draft" || ingredient.status === "retired";

  const onSave = (publish: boolean) => {
    setError(null);
    // Los dos últimos ya van en `incomplete`: TypeScript no lo deduce
    if (incomplete || !nutrients || !units) {
      setShowMissing(true);
      return;
    }
    setShowMissing(false);
    // Uno retirado puede seguir en recetas publicadas
    const recalculates =
      (ingredient?.status === "published" || ingredient?.status === "retired") &&
      (nutrientsKey(values) !== nutrientsKey(initial) || unitsKey(values) !== unitsKey(initial));
    const confirms = [
      recalculates && t("data:databaseEditors.ingredients.editor.saveRecalculateConfirm", { count: detail?.recipeCount ?? 0 }),
      publish && t("data:databaseEditors.ingredients.editor.publishConfirm"),
    ].filter(Boolean);
    if (confirms.length && !window.confirm(confirms.join("\n\n"))) return;
    save.mutate(
      {
        id: ingredient?.id ?? null,
        name: trimText(values.name),
        nutrients,
        weighingStateId: values.weighingStateId,
        sourceId: values.sourceId,
        units,
        tagIds: values.tagIds,
        publish,
      },
      {
        onSuccess: ({ id, publishError }) => {
          // Como notificación: al guardar, el formulario se remonta y perdería el error
          if (publishError) {
            add({
              type: "error",
              message: "data:databaseEditors.ingredients.editor.savedNotPublished",
              params: { message: saveErrorMessage(publishError, t) },
            });
          } else {
            add({ type: "success", message: `data:databaseEditors.ingredients.editor.${publish ? "publishedOk" : "saved"}` });
          }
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
      form.requestUpdate("weighingStateId", id);
    } else if (dialog === "sources") {
      form.requestUpdate("sourceId", id);
    } else {
      form.group("units").addRow(newUnitRow(id, options.unitDefaults));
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
        <NameFields name={values.name} lng={lng} onLng={setLng} onChange={(name) => form.requestUpdate("name", name)}>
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
        <p className="!mt-1.5 text-xs text-text-muted">{t("data:databaseEditors.ingredients.editor.brandHelp")}</p>
        {duplicate && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {t("data:databaseEditors.ingredients.editor.duplicateName", {
              name: localizedText(duplicate.name, language),
              id: duplicate.id,
            })}
          </p>
        )}
        <SimilarIngredients ingredients={similar} weighingStates={options.weighingStates} />

        <div className="grid gap-x-8 gap-y-4 lg:grid-cols-[24rem_1fr]">
          <div className="space-y-2">
            <NutritionLabel
              values={values.nutrients}
              notes={{
                kcal:
                  macroKcal !== null &&
                  t("data:databaseEditors.ingredients.editor.kcalCalculated", { kcal: macroKcal.calculated }),
                carbs: fiberIncluded && t("data:databaseEditors.ingredients.editor.fiberIncluded"),
              }}
              onChange={(field, value) => form.requestUpdate(field, value)}
            />
            {shownErrors.map((key) => (
              <p key={key} role="alert" className="text-sm text-amber-800">
                {t(`data:databaseEditors.ingredients.editor.errors.${key}`)}
              </p>
            ))}
            {macroKcal?.differs && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                {t("data:databaseEditors.ingredients.editor.kcalDiffers")}
              </p>
            )}
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-text-title">
                    {t("data:databaseEditors.ingredients.editor.weighingState")}
                  </span>
                  <select
                    value={values.weighingStateId ?? ""}
                    onChange={(e) => form.requestUpdate("weighingStateId", e.target.value ? Number(e.target.value) : "")}
                    className={`${fieldStyle} w-full`}
                  >
                    <option value="" disabled={weighingRequired}>
                      {t("data:databaseEditors.ingredients.editor.weighingStateChoose")}
                    </option>
                    <CatalogOptions kind="weighingStates" items={options.weighingStates} currentId={values.weighingStateId} />
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-sm font-medium text-text-title">{t("data:databaseEditors.ingredients.editor.source")}</span>
                  <select
                    value={values.sourceId ?? ""}
                    onChange={(e) => form.requestUpdate("sourceId", e.target.value ? Number(e.target.value) : "")}
                    className={`${fieldStyle} w-full`}
                  >
                    <option value="" disabled={sourceRequired}>
                      {t(`data:databaseEditors.ingredients.editor.${sourceRequired ? "sourceChoose" : "sourceNone"}`)}
                    </option>
                    <CatalogOptions kind="sources" items={options.sources} currentId={values.sourceId} />
                  </select>
                </label>
              </div>
              {stateMismatch && weighingState && (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  {t("data:databaseEditors.ingredients.editor.stateMismatch", { state: weighingState.name })}
                </p>
              )}
              {showMissing && weighingMissing && (
                <p role="alert" className="text-sm text-amber-800">
                  {t("data:databaseEditors.ingredients.editor.weighingStateRequired")}
                </p>
              )}
              {showMissing && sourceMissing && (
                <p role="alert" className="text-sm text-amber-800">
                  {t("data:databaseEditors.ingredients.editor.sourceRequired")}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Units
                form={form}
                usedIds={values.units.map((unit) => unit.unitId)}
                options={options.units}
                defaults={options.unitDefaults}
                focusUnitId={focusUnitId}
                onFocused={onUnitFocused}
              />
              {showMissing && !units && (
                <p role="alert" className="text-sm text-amber-800">
                  {t("data:databaseEditors.ingredients.editor.unitsInvalid")}
                </p>
              )}
            </div>

            <section className="space-y-2">
              <h3 className={sectionTitleStyle}>{t("data:databaseEditors.ingredients.editor.tagsTitle")}</h3>
              <p className="text-xs text-text-muted">{t("data:databaseEditors.ingredients.editor.tagsHelp")}</p>
              <ChipsInput
                value={values.tagIds}
                onChange={(tagIds) => form.requestUpdate("tagIds", tagIds)}
                inputProps={{ options: options.tags }}
              />
            </section>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-nutrition-green/15 pt-3 text-sm">
          <span className="text-text-muted">{t("data:databaseEditors.ingredients.editor.catalogsHelp")}</span>
          {CATALOGS.map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() => setDialog(kind)}
              className="py-1 font-semibold text-nutrition-green underline-offset-2 hover:underline"
            >
              {t(`data:databaseEditors.catalog.${kind}.title`)}
            </button>
          ))}
        </div>
      </div>

      <div className={`${cardStyle} space-y-3 p-4`}>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {t("data:databaseEditors.editor.error", { message: error })}
          </p>
        )}
        {showMissing && incomplete && (
          <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {t("data:databaseEditors.ingredients.editor.cannotSave")}{" "}
            {nameMissing.length > 0 &&
              t("data:databaseEditors.ingredients.editor.missingName", { languages: nameMissing.map(languageName).join(", ") })}
          </p>
        )}
        <TranslationStatus translation={translation} />
        <div className="flex flex-wrap justify-end gap-2">
          <TranslateButton translation={translation} disabled={busy} />
          {canPublish &&
            (ingredient && !dirty ? (
              <button type="button" onClick={onPublish} disabled={busy} className={secondaryButtonStyle}>
                {t("data:databaseEditors.ingredients.editor.publish")}
              </button>
            ) : (
              <button type="button" onClick={() => onSave(true)} disabled={busy || !dirty} className={secondaryButtonStyle}>
                {t("data:databaseEditors.ingredients.editor.saveAndPublish")}
              </button>
            ))}
          {ingredient?.status === "published" && (
            <button type="button" onClick={onRetire} disabled={busy || dirty} className={secondaryButtonStyle}>
              {t("data:databaseEditors.ingredients.editor.retire")}
            </button>
          )}
          <button type="button" onClick={() => onSave(false)} disabled={busy || !dirty} className={primaryButtonStyle}>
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
              ? values.units.map((unit) => unit.unitId)
              : [dialog === "sources" ? values.sourceId : values.weighingStateId].filter((id) => id !== null)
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

  const initial = toForm(ingredient, detailData, options.data.unitDefaults);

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
