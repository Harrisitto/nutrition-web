import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, Loader } from "lucide-react";
import { cardStyle, primaryButtonStyle } from "@src/components/styles";
import { normalizeSearch } from "@src/components/shared/recipes/helpers";
import { useNotification } from "@src/store/slices/notification/hook";
import { useFetchCustomIngredients } from "@src/services/tanstack/data/ingredients";
import {
  toRpcLines,
  useEditorRecipe,
  useEditorRecipePhoto,
  useEditorRecipes,
  useEditorRecipeTypes,
  usePublishRecipe,
  useSavedRecipeFits,
  useSaveCatalogRecipe,
  useScaleDraftByType,
  useUnpublishRecipe,
  type EditorLine,
  type EditorRecipe,
  type EditorRecipeStatus,
} from "@src/services/tanstack/data/editorRecipes";
import { actionBarStyle, fieldStyle, secondaryButtonStyle, statusBadgeStyle } from "../styles";
import { EditorLines } from "./lines";
import { TypesTable } from "./typesTable";
import { RecipePhoto } from "./photo";
import { GroupsTags } from "./groupsTags";

type FormState = Pick<EditorRecipe, "name" | "description" | "lines" | "groupIds" | "tagIds">;

const EMPTY_FORM: FormState = { name: "", description: "", lines: [], groupIds: [], tagIds: [] };

// Para saber si hay cambios sin guardar: mismo contenido, sin importar el orden de grupos y etiquetas
const formKey = (form: FormState) =>
  JSON.stringify({
    ...form,
    name: form.name.trim(),
    description: form.description.trim(),
    groupIds: [...form.groupIds].sort((a, b) => a - b),
    tagIds: [...form.tagIds].sort((a, b) => a - b),
  });

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error));

const EditorForm = ({
  recipeId,
  status,
  initial,
  onSaved,
  goBack,
}: {
  recipeId: number | null;
  status: EditorRecipeStatus | null;
  initial: FormState;
  onSaved: (id: number) => void;
  goBack: () => void;
}) => {
  const { t } = useTranslation();
  const { add } = useNotification();
  const [form, setForm] = useState<FormState>(initial);
  const [error, setError] = useState<string | null>(null);
  const { data: catalog = [] } = useFetchCustomIngredients();
  const { data: recipes } = useEditorRecipes();
  const { data: types = [] } = useEditorRecipeTypes();
  const { data: photoUrl } = useEditorRecipePhoto(recipeId);
  const { data: savedFits } = useSavedRecipeFits(status === "published" ? recipeId : null);
  const save = useSaveCatalogRecipe();
  const publish = usePublishRecipe();
  const unpublish = useUnpublishRecipe();

  const rpcLines = useMemo(() => toRpcLines(form.lines), [form.lines]);
  const scale = useScaleDraftByType(rpcLines);
  const liveFits = rpcLines?.length ? scale.data : undefined;
  const fitTypeIds = (liveFits ?? []).filter((row) => row.fits).map((row) => row.type_id);
  const dirty = formKey(form) !== formKey(initial);

  const ingredientNames = useMemo(() => new Map(catalog.map((ingredient) => [ingredient.id, ingredient.name ?? ""])), [catalog]);
  const typeColumns = form.lines.map((line) => ({
    id: line.ingredientId,
    name: ingredientNames.get(line.ingredientId) ?? `#${line.ingredientId}`,
  }));
  const typeName = (id: number) => types.find((type) => type.id === id)?.name ?? String(id);

  const duplicateName = useMemo(() => {
    const name = normalizeSearch(form.name.trim());
    return !!name && !!recipes?.some((recipe) => recipe.id !== recipeId && normalizeSearch(recipe.name.trim()) === name);
  }, [form.name, recipes, recipeId]);

  // Lo que falta para publicar; la base lo vuelve a comprobar (23514)
  const missing = [
    ...(dirty || recipeId === null ? ["unsaved"] : []),
    // Con líneas no válidas no se sabe si encaja: lo que falta lo dice el aviso de las líneas
    ...(!rpcLines || fitTypeIds.length ? [] : ["type"]),
    ...(photoUrl ? [] : ["photo"]),
    ...(form.groupIds.length ? [] : ["group"]),
  ];
  // Una publicada sigue publicada al guardarla: tiene que seguir encajando en algún tipo y tener grupo (la base da
  // 23514 si no). Perder solo algunos tipos se avisa al guardar
  const missingToSave = status === "published" ? missing.filter((key) => key === "type" || key === "group") : [];

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  const onSave = () => {
    setError(null);
    if (!rpcLines) return;
    // Una publicada que con los cambios deja de encajar en algún tipo: se avisa antes de guardar
    if (status === "published" && savedFits) {
      const lost = savedFits.filter((id) => !fitTypeIds.includes(id));
      if (lost.length && !window.confirm(t("data:databaseEditors.editor.losesTypes", { types: lost.map(typeName).join(", ") }))) {
        return;
      }
    }
    save.mutate(
      {
        id: recipeId,
        name: form.name.trim(),
        description: form.description,
        lines: rpcLines,
        groupIds: form.groupIds,
        tagIds: form.tagIds,
      },
      {
        onSuccess: (id) => {
          add({ type: "success", message: "data:databaseEditors.editor.saved" });
          onSaved(id);
        },
        onError: (e) => setError(errorMessage(e)),
      },
    );
  };

  const onPublish = () => {
    if (recipeId === null) return;
    setError(null);
    publish.mutate(recipeId, {
      onSuccess: () => add({ type: "success", message: "data:databaseEditors.editor.publishedOk" }),
      onError: (e) => setError(errorMessage(e)),
    });
  };

  const onUnpublish = () => {
    if (recipeId === null || !window.confirm(t("data:databaseEditors.editor.unpublishConfirm"))) return;
    setError(null);
    unpublish.mutate(recipeId, {
      onSuccess: () => add({ type: "success", message: "data:databaseEditors.editor.unpublishedOk" }),
      onError: (e) => setError(errorMessage(e)),
    });
  };

  const onBack = () => {
    if (dirty && !window.confirm(t("data:databaseEditors.editor.unsavedChanges"))) return;
    goBack();
  };

  const busy = save.isPending || publish.isPending || unpublish.isPending;
  // Lo que falta y el aviso de tipos perdidos salen de la tabla por tipos: no se guarda hasta que refleje las líneas
  const scalePending = (!!rpcLines?.length && scale.pending) || (status === "published" && !savedFits);

  return (
    <div className="w-full space-y-4 animate-fade-in">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1 rounded-lg p-2 text-sm font-medium text-nutrition-green transition-colors hover:bg-white-green/60"
      >
        <ChevronLeft size={18} />
        {t("data:databaseEditors.recipes.backToList")}
      </button>

      <div className={`${cardStyle} space-y-4 p-5`}>
        <div className="flex flex-wrap items-center gap-2">
          {recipeId !== null && <span className="text-xs text-text-muted">{t("data:databaseEditors.recipes.id")} {recipeId}</span>}
          {status ? (
            <span className={statusBadgeStyle[status]}>{t(`data:databaseEditors.recipes.status.${status}`)}</span>
          ) : (
            <span className="text-sm font-semibold text-text-title">{t("data:databaseEditors.editor.newTitle")}</span>
          )}
        </div>
        {status === "request" && <p className="text-sm text-amber-800">{t("data:databaseEditors.editor.request")}</p>}

        <label className="block space-y-1">
          <span className="text-sm font-medium text-text-title">{t("data:databaseEditors.editor.name")}</span>
          <input type="text" value={form.name} onChange={(e) => set("name", e.target.value)} className={`${fieldStyle} w-full`} />
          {duplicateName && <span className="text-xs text-amber-800">{t("data:databaseEditors.editor.duplicateName")}</span>}
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-text-title">{t("data:databaseEditors.editor.description")}</span>
          <textarea
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            rows={6}
            className={`${fieldStyle} w-full`}
          />
        </label>
      </div>

      <div className={`${cardStyle} p-5`}>
        <EditorLines
          lines={form.lines}
          onChange={(lines: EditorLine[]) => set("lines", lines)}
          catalog={catalog}
          invalid={!rpcLines}
        />
      </div>

      <div className={`${cardStyle} p-5`}>
        <TypesTable
          fits={liveFits}
          loading={scale.pending}
          types={types}
          columns={typeColumns}
        />
      </div>

      <div className={`${cardStyle} space-y-6 p-5`}>
        <GroupsTags
          groupIds={form.groupIds}
          tagIds={form.tagIds}
          onChangeGroups={(ids) => set("groupIds", ids)}
          onChangeTags={(ids) => set("tagIds", ids)}
        />
        <RecipePhoto recipeId={recipeId} onError={setError} />
      </div>

      <div className={`${actionBarStyle} space-y-3 p-4`}>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {t("data:databaseEditors.editor.error", { message: error })}
          </p>
        )}
        {status !== "published" && missing.length > 0 && (
          <p className="text-sm text-text-muted">
            {t("data:databaseEditors.editor.missing.title")}{" "}
            {missing.map((key) => t(`data:databaseEditors.editor.missing.${key}`)).join(", ")}
          </p>
        )}
        {missingToSave.length > 0 && (
          <p className="text-sm text-amber-800">
            {t("data:databaseEditors.editor.missing.titleSave")}{" "}
            {missingToSave.map((key) => t(`data:databaseEditors.editor.missing.${key}`)).join(", ")}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          {status === "published" ? (
            <button type="button" onClick={onUnpublish} disabled={busy || dirty} className={secondaryButtonStyle}>
              {t("data:databaseEditors.editor.unpublish")}
            </button>
          ) : (
            recipeId !== null && (
              <button type="button" onClick={onPublish} disabled={busy || missing.length > 0} className={secondaryButtonStyle}>
                {t("data:databaseEditors.editor.publish")}
              </button>
            )
          )}
          <button
            type="button"
            onClick={onSave}
            disabled={busy || scalePending || !dirty || !rpcLines || !form.name.trim() || missingToSave.length > 0}
            className={primaryButtonStyle}
          >
            {save.isPending ? t("data:databaseEditors.editor.saving") : t("data:databaseEditors.editor.save")}
          </button>
        </div>
      </div>
    </div>
  );
};

// Editor de una receta del catálogo (recipeId) o de una nueva (null). Al guardar una nueva, onSaved recibe su id
export const RecipeEditor = ({
  recipeId,
  onSaved,
  goBack,
}: {
  recipeId: number | null;
  onSaved: (id: number) => void;
  goBack: () => void;
}) => {
  const { data: recipe, isLoading } = useEditorRecipe(recipeId);
  // Sin el catálogo, las líneas y la tabla por tipos no tienen el nombre de los alimentos
  const { isLoading: catalogLoading } = useFetchCustomIngredients();

  if (catalogLoading || (recipeId !== null && (isLoading || !recipe))) {
    return (
      <div className="flex items-center justify-center p-8 text-nutrition-green">
        <Loader className="animate-spin" />
      </div>
    );
  }

  // La key remonta el formulario con lo guardado cuando cambia la receta o su estado
  return (
    <EditorForm
      key={recipe ? `${recipe.id}-${recipe.status}-${formKey(recipe)}` : "new"}
      recipeId={recipeId}
      status={recipe?.status ?? null}
      initial={recipe ? { name: recipe.name, description: recipe.description, lines: recipe.lines, groupIds: recipe.groupIds, tagIds: recipe.tagIds } : EMPTY_FORM}
      onSaved={onSaved}
      goBack={goBack}
    />
  );
};
