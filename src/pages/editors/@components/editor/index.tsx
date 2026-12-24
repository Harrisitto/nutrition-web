import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { AlertTriangle, Check, ChevronLeft, Languages, Loader } from "lucide-react";
import { cardStyle, primaryButtonStyle } from "@src/components/styles";
import { normalizeSearch } from "@src/components/shared/recipes/helpers";
import { useNotification } from "@src/store/slices/notification/hook";
import { useFetchCustomIngredients } from "@src/services/tanstack/data/ingredients";
import { useTranslateText, type TranslateRequestItem } from "@src/services/tanstack/data/editorTranslate";
import {
  toRpcLines,
  toSaveLines,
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
import {
  CONTENT_LANGUAGES,
  missingLanguages,
  type ContentLanguage,
  type PartialTranslatedText,
  type TranslatedText,
} from "@src/helpers/translatedText";
import { TypesTable } from "./typesTable";
import { RecipePhoto } from "./photo";
import { GroupsTags } from "./groupsTags";

// Nombre y preparación se editan en todos los idiomas de contenido. No se usa `useForm` (@src/hooks/form): su config
// es una lista fija de campos con estado interno por campo, y aquí el estado tiene que vivir en el componente para
// calcular los cambios pendientes y los idiomas que faltan, y los campos salen de CONTENT_LANGUAGES.
type FormState = Pick<EditorRecipe, "lines" | "groupIds" | "tagIds"> & {
  name: PartialTranslatedText;
  description: PartialTranslatedText;
};
type TextField = "name" | "description";

const EMPTY_FORM: FormState = { name: {}, description: {}, lines: [], groupIds: [], tagIds: [] };

// Textos con todos los idiomas recortados, para comparar sin que importe un idioma ausente o en blanco
const normalizeText = (text: PartialTranslatedText) =>
  Object.fromEntries(CONTENT_LANGUAGES.map((lng) => [lng, text[lng]?.trim() ?? ""]));

// Para saber si hay cambios sin guardar: mismo contenido, sin importar el orden de grupos y etiquetas
const formKey = (form: FormState) =>
  JSON.stringify({
    ...form,
    // Comentarios de línea normalizados: escribir y borrar no cuenta como cambio
    lines: form.lines.map((line) => ({ ...line, comment: normalizeText(line.comment) })),
    name: normalizeText(form.name),
    description: normalizeText(form.description),
    groupIds: [...form.groupIds].sort((a, b) => a - b),
    tagIds: [...form.tagIds].sort((a, b) => a - b),
  });

const trimText = (text: PartialTranslatedText) => normalizeText(text) as TranslatedText;

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : String((error as { message?: string })?.message ?? error));

// 22023 (campo con tipo incorrecto o comentario sin los cinco idiomas) y 23503 (método de cocinado inexistente) del guardado
const saveErrorMessage = (error: unknown, t: TFunction) => {
  const code = (error as { code?: string } | null)?.code;
  if (code === "23503") return t("data:databaseEditors.editor.errors.unknownCookingMethod");
  if (code === "22023") return t("data:databaseEditors.editor.errors.invalidInput", { message: errorMessage(error) });
  return errorMessage(error);
};

// Idioma de origen de un texto: el activo si lo tiene; si no, el primero de CONTENT_LANGUAGES que lo tenga
const sourceLanguage = (text: PartialTranslatedText, active: ContentLanguage) =>
  [active, ...CONTENT_LANGUAGES].find((code) => text[code]?.trim());

// Un texto necesita traducción si tiene algo escrito y le falta algún idioma (el nombre, siempre que falte alguno)
const needsTranslation = (text: PartialTranslatedText) => missingLanguages(text).length > 0 && !!sourceLanguage(text, "es");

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
  const { t, i18n } = useTranslation();
  const { add } = useNotification();
  const [form, setForm] = useState<FormState>(initial);
  const [error, setError] = useState<string | null>(null);
  // Textos rellenados por la última traducción (aviso breve junto a las acciones)
  const [translated, setTranslated] = useState<number | null>(null);
  const [lng, setLng] = useState<ContentLanguage>("es");
  // Idiomas que faltaban al intentar guardar; se limpia al editar un texto
  const [incomplete, setIncomplete] = useState<Record<TextField, ContentLanguage[]> | null>(null);
  // Líneas con el comentario a medias al intentar guardar; se limpia al editar las líneas
  const [incompleteComments, setIncompleteComments] = useState<{ ingredientId: number; languages: ContentLanguage[] }[]>([]);
  const { data: catalog = [] } = useFetchCustomIngredients();
  const { data: recipes } = useEditorRecipes();
  const { data: types = [] } = useEditorRecipeTypes();
  const { data: photoUrl } = useEditorRecipePhoto(recipeId);
  const { data: savedFits } = useSavedRecipeFits(status === "published" ? recipeId : null);
  const save = useSaveCatalogRecipe();
  const publish = usePublishRecipe();
  const unpublish = useUnpublishRecipe();
  const translate = useTranslateText();

  const formRef = useRef(form);
  formRef.current = form;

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
    // El catálogo se compara por el nombre en español
    const name = normalizeSearch(form.name.es?.trim() ?? "");
    return !!name && !!recipes?.some((recipe) => recipe.id !== recipeId && normalizeSearch(recipe.name.trim()) === name);
  }, [form.name.es, recipes, recipeId]);

  // Textos con algún idioma vacío: la base exige los cinco al guardar y publicar
  const pendingTranslation =
    missingLanguages(form.name).length > 0 ||
    needsTranslation(form.description) ||
    form.lines.some((line) => needsTranslation(line.comment));

  // Lo que falta para publicar; la base lo vuelve a comprobar (23514)
  const missing = [
    ...(dirty || recipeId === null ? ["unsaved"] : []),
    // Con líneas no válidas no se sabe si encaja: lo que falta lo dice el aviso de las líneas
    ...(!rpcLines || fitTypeIds.length ? [] : ["type"]),
    ...(photoUrl ? [] : ["photo"]),
    ...(form.groupIds.length ? [] : ["group"]),
    // Publicar exige los cinco idiomas en lo que se publica
    ...(pendingTranslation ? ["translations"] : []),
  ];
  // Una publicada sigue publicada al guardarla: tiene que seguir encajando en algún tipo y tener grupo (la base da
  // 23514 si no). Perder solo algunos tipos se avisa al guardar
  const missingToSave = status === "published" ? missing.filter((key) => key === "type" || key === "group") : [];
  // Sin nombre en ningún idioma no hay texto de origen
  const canTranslate = !!sourceLanguage(form.name, lng);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }));
  const setText = (field: TextField, language: ContentLanguage, value: string) => {
    setIncomplete(null);
    setForm((prev) => ({ ...prev, [field]: { ...prev[field], [language]: value } }));
  };

  const languageName = useMemo(() => {
    const names = new Intl.DisplayNames([i18n.language], { type: "language" });
    return (code: ContentLanguage) => names.of(code) ?? code;
  }, [i18n.language]);
  const nameMissing = missingLanguages(form.name);
  const descriptionMissing = missingLanguages(form.description);
  // La preparación es opcional, pero si se empieza en un idioma hay que completarla en todos
  const descriptionStarted = descriptionMissing.length < CONTENT_LANGUAGES.length;
  const languageIncomplete = (code: ContentLanguage) =>
    nameMissing.includes(code) || (descriptionStarted && descriptionMissing.includes(code));

  // Texto para sugerir grupos y etiquetas: el idioma activo si tiene nombre; si no, el primero que lo tenga
  const suggestSource = useMemo(() => {
    const code = [lng, ...CONTENT_LANGUAGES].find((c) => form.name[c]?.trim());
    if (!code) return null;
    return { name: form.name[code]!.trim(), preparation: form.description[code]?.trim() ?? "" };
  }, [lng, form.name, form.description]);

  // Ingredientes de las líneas actuales (incluso sin guardar). El catálogo solo trae el nombre en el idioma de la
  // interfaz, así que van en ese idioma aunque el nombre/preparación vayan en otro. Líneas sin nombre se omiten
  const suggestIngredients = useMemo(
    () => form.lines.map((line) => ingredientNames.get(line.ingredientId)?.trim() ?? "").filter(Boolean),
    [form.lines, ingredientNames],
  );

  const onSave = () => {
    setError(null);
    const saveLines = toSaveLines(form.lines, initial.lines);
    if (!rpcLines || !saveLines) return;
    // Un comentario de línea a medias no se guarda: la base exige los cinco idiomas (22023)
    if (saveLines.incomplete.length) {
      setIncompleteComments(saveLines.incomplete);
      return;
    }
    // Nada de guardar parcial: la base exige los cinco idiomas (23514)
    const missingDescription = descriptionStarted ? descriptionMissing : [];
    if (nameMissing.length || missingDescription.length) {
      setIncomplete({ name: nameMissing, description: missingDescription });
      return;
    }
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
        name: trimText(form.name),
        description: descriptionStarted ? trimText(form.description) : null,
        lines: saveLines.lines,
        groupIds: form.groupIds,
        tagIds: form.tagIds,
      },
      {
        onSuccess: (id) => {
          add({ type: "success", message: "data:databaseEditors.editor.saved" });
          onSaved(id);
        },
        onError: (e) => setError(saveErrorMessage(e, t)),
      },
    );
  };

  const onTranslate = () => {
    // Un solo envío con todo lo que falta; el id de cada comentario es el índice de su línea
    const candidates: { id: string; text: PartialTranslatedText }[] = [
      { id: "name", text: form.name },
      { id: "description", text: form.description },
      ...form.lines.map((line, index) => ({ id: `comment:${index}`, text: line.comment })),
    ];
    const items: TranslateRequestItem[] = [];
    for (const { id, text } of candidates) {
      const source = sourceLanguage(text, lng);
      if (source && missingLanguages(text).length) items.push({ id, language: source, text: text[source]!.trim() });
    }
    if (!items.length) return;
    setError(null);
    setTranslated(null);
    translate.mutate(items, {
      onSuccess: (result) => {
        // Se rellena sobre el estado actual y solo los idiomas que siguen vacíos: nunca se pisa texto
        const current = formRef.current;
        let filled = 0;
        const fill = (text: PartialTranslatedText, id: string) => {
          const next = { ...text };
          for (const code of missingLanguages(text)) {
            const value = result[id]?.[code];
            if (value?.trim()) {
              next[code] = value;
              filled++;
            }
          }
          return next;
        };
        const next: FormState = {
          ...current,
          name: fill(current.name, "name"),
          description: fill(current.description, "description"),
          lines: current.lines.map((line, index) => ({ ...line, comment: fill(line.comment, `comment:${index}`) })),
        };
        setIncomplete(null);
        setIncompleteComments([]);
        setForm(next);
        setTranslated(filled);
      },
    });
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

  const busy = save.isPending || publish.isPending || unpublish.isPending || translate.isPending;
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
        <div role="tablist" aria-label={t("data:databaseEditors.editor.languages.label")} className="flex flex-wrap gap-1 rounded-xl bg-white-green/60 p-1">
          {CONTENT_LANGUAGES.map((code) => {
            const selected = code === lng;
            const warn = languageIncomplete(code);
            return (
              <button
                key={code}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setLng(code)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium capitalize transition ${
                  selected ? "bg-white text-dark-green shadow-sm" : "text-text-muted hover:text-dark-green"
                }`}
              >
                {languageName(code)}
                {warn ? (
                  <AlertTriangle size={14} className="text-amber-700" aria-label={t("data:databaseEditors.editor.languages.incomplete")} />
                ) : (
                  <Check size={14} className="text-nutrition-green" aria-label={t("data:databaseEditors.editor.languages.complete")} />
                )}
              </button>
            );
          })}
        </div>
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
          <input
            type="text"
            lang={lng}
            value={form.name[lng] ?? ""}
            onChange={(e) => setText("name", lng, e.target.value)}
            className={`${fieldStyle} w-full`}
          />
          {lng === "es" && duplicateName && <span className="text-xs text-amber-800">{t("data:databaseEditors.editor.duplicateName")}</span>}
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-text-title">{t("data:databaseEditors.editor.description")}</span>
          <textarea
            lang={lng}
            value={form.description[lng] ?? ""}
            onChange={(e) => setText("description", lng, e.target.value)}
            rows={6}
            className={`${fieldStyle} w-full`}
          />
        </label>
      </div>

      <div className={`${cardStyle} p-5`}>
        <EditorLines
          lines={form.lines}
          onChange={(lines: EditorLine[]) => {
            setIncompleteComments([]);
            set("lines", lines);
          }}
          catalog={catalog}
          invalid={!rpcLines}
          lng={lng}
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
          source={suggestSource}
          ingredientNames={suggestIngredients}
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
        {incomplete && (
          <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {t("data:databaseEditors.editor.languages.cannotSave")}{" "}
            {(["name", "description"] as const)
              .filter((field) => incomplete[field].length)
              .map((field) =>
                t(`data:databaseEditors.editor.languages.missing.${field}`, { languages: incomplete[field].map(languageName).join(", ") }),
              )
              .join(" ")}
          </p>
        )}
        {incompleteComments.length > 0 && (
          <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {t("data:databaseEditors.editor.commentsIncomplete", {
              lines: incompleteComments
                .map((item) =>
                  t("data:databaseEditors.editor.commentIncompleteLine", {
                    name: ingredientNames.get(item.ingredientId) || `#${item.ingredientId}`,
                    languages: item.languages.map(languageName).join(", "),
                  }),
                )
                .join(" "),
            })}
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
        {translated !== null && (
          <p role="status" className="text-sm text-nutrition-green">
            {translated > 0
              ? t("data:databaseEditors.editor.translate.done", { count: translated })
              : t("data:databaseEditors.editor.translate.none")}
          </p>
        )}
        {pendingTranslation && (
          <p className="text-xs text-text-muted">{t("data:databaseEditors.aiNotice")}</p>
        )}
        {pendingTranslation && (
          <p className="text-sm text-text-muted">
            {canTranslate ? t("data:databaseEditors.editor.translate.help") : t("data:databaseEditors.editor.translate.noSource")}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          {pendingTranslation && (
            <button type="button" onClick={onTranslate} disabled={busy || !canTranslate} className={secondaryButtonStyle}>
              {translate.isPending ? <Loader size={16} className="animate-spin" /> : <Languages size={16} />}
              {translate.isPending ? t("data:databaseEditors.editor.translate.translating") : t("data:databaseEditors.editor.translate.button")}
            </button>
          )}
          {status === "published" ? (
            <button type="button" onClick={onUnpublish} disabled={busy || dirty} className={secondaryButtonStyle}>
              {t("data:databaseEditors.editor.unpublish")}
            </button>
          ) : (
            recipeId !== null &&
            !pendingTranslation && (
              <button type="button" onClick={onPublish} disabled={busy || missing.length > 0} className={secondaryButtonStyle}>
                {t("data:databaseEditors.editor.publish")}
              </button>
            )
          )}
          <button
            type="button"
            onClick={onSave}
            disabled={busy || scalePending || !dirty || !rpcLines || missingToSave.length > 0}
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
      key={recipe ? `${recipe.id}-${recipe.status}-${formKey({ ...recipe, name: recipe.name, description: recipe.description })}` : "new"}
      recipeId={recipeId}
      status={recipe?.status ?? null}
      initial={recipe ? { name: recipe.name, description: recipe.description, lines: recipe.lines, groupIds: recipe.groupIds, tagIds: recipe.tagIds } : EMPTY_FORM}
      onSaved={onSaved}
      goBack={goBack}
    />
  );
};
