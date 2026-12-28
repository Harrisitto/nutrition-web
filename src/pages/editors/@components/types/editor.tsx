import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, Copy, Languages, Loader } from "lucide-react";
import { cardStyle, primaryButtonStyle } from "@src/components/styles";
import useForm from "@src/hooks/form";
import useField from "@src/hooks/form/useField";
import { defineField } from "@src/hooks/form/types";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { useNotification } from "@src/store/slices/notification/hook";
import {
  CONTENT_LANGUAGES,
  fillMissingLanguages,
  missingLanguages,
  sourceLanguage,
  trimText,
  type ContentLanguage,
  type PartialTranslatedText,
} from "@src/helpers/translatedText";
import { useTranslateText, type TranslateRequestItem } from "@src/services/tanstack/data/editorTranslate";
import {
  closestPublishedType,
  localizedText,
  sameMacrosType,
  typeKcal,
  useEditorTypes,
  useSaveEditorType,
  useTransitionEditorType,
  type EditorType,
  type TypeMacros,
} from "@src/services/tanstack/data/editorRecipeTypes";
import { TranslatedInput } from "@src/components/shared/translatedText/formInput";
import { actionBarStyle, fieldStyle, secondaryButtonStyle, statusBadgeStyle } from "../styles";
import { errorMessage } from "../errorMessage";
import { LanguageTabs } from "../languageTabs";
import { useLanguageName } from "../catalog/useName";

const TEXT_FIELDS = ["name", "comment"] as const;
type TextField = (typeof TEXT_FIELDS)[number];
const MACRO_FIELDS = [
  ["hc", "carbs"],
  ["prot", "protein"],
  ["fat", "fat"],
] as const;
// Las kcal se guardan en un smallint (máx. 32767): con 1000 g de cada macro no se pasa
const MAX_MACRO = 1000;

// Las macros van como texto, tal cual se escriben
type FormState = Record<TextField, PartialTranslatedText> & Record<keyof TypeMacros, string>;

const EMPTY_FORM: FormState = { name: {}, comment: {}, hc: "", prot: "", fat: "" };

const toForm = (type: EditorType): FormState => ({
  name: type.name,
  comment: type.comment,
  hc: String(type.hc),
  prot: String(type.prot),
  fat: String(type.fat),
});

const toConfig = (initial: FormState) => [
  defineField({ id: "name", type: "translatedText", currentValue: initial.name, inputProps: {} }),
  defineField({ id: "comment", type: "translatedText", currentValue: initial.comment, inputProps: { rows: 3 } }),
  defineField({ id: "hc", type: "text", currentValue: initial.hc, inputProps: {} }),
  defineField({ id: "prot", type: "text", currentValue: initial.prot, inputProps: {} }),
  defineField({ id: "fat", type: "text", currentValue: initial.fat, inputProps: {} }),
];

// La página usa casi todos los valores: se leen juntos
const getValues = (values: FormState) => values;

const formKey = (form: FormState) => JSON.stringify({ ...form, name: trimText(form.name), comment: trimText(form.comment) });

const parseMacro = (value: string) => {
  const text = value.trim();
  if (!/^\d+$/.test(text)) return null;
  const number = Number(text);
  return number <= MAX_MACRO ? number : null;
};

// null si alguna no es un entero válido o si todas son 0 (un tipo sin macros no encaja con ninguna comida)
const parseMacros = (form: FormState): TypeMacros | null => {
  const hc = parseMacro(form.hc);
  const prot = parseMacro(form.prot);
  const fat = parseMacro(form.fat);
  if (hc === null || prot === null || fat === null || hc + prot + fat === 0) return null;
  return { hc, prot, fat };
};

const EditorForm = ({
  type,
  types,
  onSaved,
  goBack,
}: {
  type: EditorType | null;
  types: EditorType[];
  onSaved: (id: number) => void;
  goBack: () => void;
}) => {
  const { t } = useTranslation();
  const language = useLanguageCode();
  const { add } = useNotification();
  const initial = type ? toForm(type) : EMPTY_FORM;
  const [config] = useState(() => toConfig(initial));
  const { form, derivedState: values } = useForm({ config, calculateDerivedState: getValues });
  const name = useField(form, "name");
  const comment = useField(form, "comment");
  const [error, setError] = useState<string | null>(null);
  const [lng, setLng] = useState<ContentLanguage>("es");
  // Textos rellenados por la última traducción
  const [translated, setTranslated] = useState<number | null>(null);
  // Se ha intentado guardar con algo incompleto
  const [showMissing, setShowMissing] = useState(false);
  const save = useSaveEditorType();
  const transition = useTransitionEditorType();
  const translate = useTranslateText();

  const languageName = useLanguageName();

  const dirty = formKey(values) !== formKey(initial);
  const macros = parseMacros(values);
  const hc = parseMacro(values.hc);
  const prot = parseMacro(values.prot);
  const fat = parseMacro(values.fat);
  const kcal = hc === null || prot === null || fat === null ? null : typeKcal(hc, prot, fat);
  // Mientras se rellenan no se avisa; sí en cuanto hay algo mal escrito, las tres son 0 o se intenta guardar
  const macrosWrong =
    !macros &&
    (showMissing ||
      MACRO_FIELDS.some(([key]) => values[key].trim() !== "" && parseMacro(values[key]) === null) ||
      MACRO_FIELDS.every(([key]) => parseMacro(values[key]) === 0));

  const nameMissing = missingLanguages(values.name);
  const commentMissing = missingLanguages(values.comment);
  // El comentario es opcional, pero si se empieza en un idioma hay que completarlo en todos
  const commentStarted = commentMissing.length < CONTENT_LANGUAGES.length;
  const languageIncomplete = (code: ContentLanguage) =>
    nameMissing.includes(code) || (commentStarted && commentMissing.includes(code));
  const pendingTranslation = nameMissing.length > 0 || (commentStarted && commentMissing.length > 0);
  const translatable = TEXT_FIELDS.flatMap((field) => {
    const source = sourceLanguage(values[field], lng);
    return source && missingLanguages(values[field]).length
      ? [{ id: field, language: source, text: values[field][source]!.trim() }]
      : [];
  });

  const displayName = (other: EditorType) => localizedText(other.name, language) || String(other.id);
  const sameType = macros ? sameMacrosType(macros, types, type?.id) : null;
  const sameWarning = sameType ? t("data:databaseEditors.types.editor.sameMacros", { type: displayName(sameType) }) : null;

  // Los nombres suelen ser códigos, iguales en todos los idiomas
  const activeName = values.name[lng]?.trim();
  const fillName = () => {
    if (!activeName) return;
    name.onChange(fillMissingLanguages(name.value, Object.fromEntries(CONTENT_LANGUAGES.map((code) => [code, activeName]))).text);
  };

  const onTranslate = () => {
    if (!translatable.length) return;
    const items: TranslateRequestItem[] = translatable;
    setError(null);
    setTranslated(null);
    translate.mutate(items, {
      onSuccess: (result) => {
        // Sobre lo escrito ahora, no lo de cuando se pulsó el botón
        const current = form.getState();
        let count = 0;
        for (const field of TEXT_FIELDS) {
          const { text, filled } = fillMissingLanguages(current[field], result[field]);
          form.requestUpdate(field, text);
          count += filled;
        }
        setTranslated(count);
      },
    });
  };

  const onSave = () => {
    setError(null);
    if (!macros || nameMissing.length || (commentStarted && commentMissing.length)) {
      setShowMissing(true);
      return;
    }
    setShowMissing(false);
    const macrosChanged = !!type && MACRO_FIELDS.some(([key]) => macros[key] !== type[key]);
    if (type?.status === "published" && macrosChanged && !window.confirm(t("data:databaseEditors.types.editor.saveMacrosConfirm"))) {
      return;
    }
    save.mutate(
      {
        id: type?.id ?? null,
        name: trimText(values.name),
        comment: commentStarted ? trimText(values.comment) : null,
        ...macros,
        kcal: typeKcal(macros.hc, macros.prot, macros.fat),
      },
      {
        onSuccess: (id) => {
          add({ type: "success", message: "data:databaseEditors.types.editor.saved" });
          onSaved(id);
        },
        onError: (e) => setError(errorMessage(e)),
      },
    );
  };

  const changeStatus = (to: "published" | "retired") => {
    if (!type) return;
    setError(null);
    transition.mutate(
      { id: type.id, to },
      {
        onSuccess: () =>
          add({
            type: "success",
            message: `data:databaseEditors.types.editor.${to === "published" ? "publishedOk" : "retiredOk"}`,
          }),
        onError: (e) => setError(errorMessage(e)),
      },
    );
  };

  const onPublish = () => {
    const confirm = t("data:databaseEditors.types.editor.publishConfirm");
    if (window.confirm(sameWarning ? `${sameWarning}\n\n${confirm}` : confirm)) changeStatus("published");
  };

  const onRetire = () => {
    if (!type) return;
    const next = closestPublishedType(type, types, type.id);
    const consequence = next
      ? t("data:databaseEditors.types.editor.retireShows", { type: displayName(next) })
      : t("data:databaseEditors.types.editor.retireNone");
    if (window.confirm(t("data:databaseEditors.types.editor.retireConfirm", { consequence }))) changeStatus("retired");
  };

  const onBack = () => {
    if (dirty && !window.confirm(t("data:databaseEditors.editor.unsavedChanges"))) return;
    goBack();
  };

  const busy = save.isPending || transition.isPending || translate.isPending;

  return (
    <div className="w-full space-y-4 animate-fade-in">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1 rounded-lg p-2 text-sm font-medium text-nutrition-green transition-colors hover:bg-white-green/60"
      >
        <ChevronLeft size={18} />
        {t("data:databaseEditors.types.backToList")}
      </button>

      <div className={`${cardStyle} space-y-4 p-5`}>
        <LanguageTabs lng={lng} onLng={setLng} isIncomplete={languageIncomplete} />

        <div className="flex flex-wrap items-center gap-2">
          {type ? (
            <>
              <span className="text-xs text-text-muted">
                {t("data:databaseEditors.types.id")} {type.id}
              </span>
              <span className={statusBadgeStyle[type.status]}>{t(`data:databaseEditors.types.status.${type.status}`)}</span>
            </>
          ) : (
            <span className="text-sm font-semibold text-text-title">{t("data:databaseEditors.types.editor.newTitle")}</span>
          )}
        </div>

        <TranslatedInput
          value={name.value}
          onChange={name.onChange}
          inputProps={{ ...name.inputProps, lng, label: t("data:databaseEditors.types.editor.name") }}
        />
        <button
          type="button"
          onClick={fillName}
          disabled={busy || !activeName || !nameMissing.length}
          className={`${secondaryButtonStyle} gap-1`}
        >
          <Copy size={16} />
          {t("data:databaseEditors.types.editor.sameName")}
        </button>
        <TranslatedInput
          value={comment.value}
          onChange={comment.onChange}
          inputProps={{ ...comment.inputProps, lng, label: t("data:databaseEditors.types.editor.comment") }}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {MACRO_FIELDS.map(([key, label]) => (
            <label key={key} className="block space-y-1">
              <span className="text-sm font-medium text-text-title">{t(`data:databaseEditors.types.editor.${label}`)}</span>
              <input
                type="text"
                inputMode="numeric"
                value={values[key]}
                onChange={(e) => form.requestUpdate(key, e.target.value)}
                className={`${fieldStyle} w-full tabular-nums`}
              />
            </label>
          ))}
          <label className="block space-y-1">
            <span className="text-sm font-medium text-text-title">{t("data:databaseEditors.types.editor.kcal")}</span>
            <input type="text" readOnly value={kcal ?? "-"} className={`${fieldStyle} w-full tabular-nums text-text-muted`} />
          </label>
        </div>
        {macrosWrong && (
          <p role="alert" className="text-sm text-amber-800">
            {t("data:databaseEditors.types.editor.macrosInvalid")}
          </p>
        )}
        {sameWarning && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{sameWarning}</p>}
      </div>

      <div className={`${actionBarStyle} space-y-3 p-4`}>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {t("data:databaseEditors.editor.error", { message: error })}
          </p>
        )}
        {showMissing && (nameMissing.length > 0 || (commentStarted && commentMissing.length > 0)) && (
          <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {t("data:databaseEditors.editor.languages.cannotSave")}{" "}
            {nameMissing.length > 0 &&
              t("data:databaseEditors.types.editor.missingName", { languages: nameMissing.map(languageName).join(", ") })}{" "}
            {commentStarted &&
              commentMissing.length > 0 &&
              t("data:databaseEditors.types.editor.missingComment", { languages: commentMissing.map(languageName).join(", ") })}
          </p>
        )}
        {translated !== null && (
          <p role="status" className="text-sm text-nutrition-green">
            {translated > 0
              ? t("data:databaseEditors.types.editor.translate.done", { count: translated })
              : t("data:databaseEditors.types.editor.translate.none")}
          </p>
        )}
        {pendingTranslation && (
          <>
            <p className="text-xs text-text-muted">{t("data:databaseEditors.aiNotice")}</p>
            <p className="text-sm text-text-muted">
              {translatable.length
                ? t("data:databaseEditors.types.editor.translate.help")
                : t("data:databaseEditors.types.editor.translate.noSource")}
            </p>
          </>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          {pendingTranslation && (
            <button type="button" onClick={onTranslate} disabled={busy || !translatable.length} className={secondaryButtonStyle}>
              {translate.isPending ? <Loader size={16} className="animate-spin" /> : <Languages size={16} />}
              {translate.isPending
                ? t("data:databaseEditors.types.editor.translate.translating")
                : t("data:databaseEditors.types.editor.translate.button")}
            </button>
          )}
          {type && type.status !== "published" && (
            <button type="button" onClick={onPublish} disabled={busy || dirty} className={secondaryButtonStyle}>
              {t("data:databaseEditors.types.editor.publish")}
            </button>
          )}
          {type?.status === "published" && (
            <button type="button" onClick={onRetire} disabled={busy || dirty} className={secondaryButtonStyle}>
              {t("data:databaseEditors.types.editor.retire")}
            </button>
          )}
          <button type="button" onClick={onSave} disabled={busy || !dirty} className={primaryButtonStyle}>
            {save.isPending ? t("data:databaseEditors.types.editor.saving") : t("data:databaseEditors.types.editor.save")}
          </button>
        </div>
      </div>
    </div>
  );
};

// Editor de un tipo de comida (typeId) o de uno nuevo (null). Espera a la lista: hace falta para los avisos
export const TypeEditor = ({
  typeId,
  onSaved,
  goBack,
}: {
  typeId: number | null;
  onSaved: (id: number) => void;
  goBack: () => void;
}) => {
  const { t } = useTranslation();
  const { data: types, isLoading, isFetching } = useEditorTypes();
  const type = types?.find((item) => item.id === typeId) ?? null;

  if (!types || (typeId !== null && !type)) {
    // Un tipo recién creado no está en la lista hasta que se vuelve a pedir
    return isLoading || isFetching ? (
      <div className="flex items-center justify-center p-8 text-nutrition-green">
        <Loader className="animate-spin" />
      </div>
    ) : (
      <button type="button" onClick={goBack} aria-label={t("system:a11y.back")} className={secondaryButtonStyle}>
        <ChevronLeft size={16} aria-hidden="true" />
      </button>
    );
  }

  // La key remonta el formulario con lo guardado cuando cambia el tipo o su estado
  return (
    <EditorForm
      key={type ? `${type.id}-${type.status}-${formKey(toForm(type))}` : "new"}
      type={type}
      types={types}
      onSaved={onSaved}
      goBack={goBack}
    />
  );
};
