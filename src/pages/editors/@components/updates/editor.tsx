import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ChevronLeft, Languages, Loader, Plus, Trash2 } from "lucide-react";
import { cardStyle, primaryButtonStyle } from "@src/components/styles";
import useForm from "@src/hooks/form";
import useField from "@src/hooks/form/useField";
import useGroup from "@src/hooks/form/useGroup";
import type { Form } from "@src/hooks/form/class";
import { defineField, defineGroup, type FormValues } from "@src/hooks/form/types";
import { useNotification } from "@src/store/slices/notification/hook";
import {
  CONTENT_LANGUAGES,
  fillMissingLanguages,
  missingLanguages,
  sourceLanguage,
  type ContentLanguage,
  type PartialTranslatedText,
} from "@src/helpers/translatedText";
import { useTranslateText, type TranslateRequestItem } from "@src/services/tanstack/data/editorTranslate";
import {
  useDeleteEditorUpdate,
  useEditorUpdates,
  useSaveEditorUpdate,
  type EditorUpdate,
  type EditorUpdateChange,
} from "@src/services/tanstack/data/editorUpdates";
import { fieldStyle, secondaryButtonStyle } from "../styles";
import { TranslatedInput } from "@src/components/shared/translatedText/formInput";
import { LanguageTabs } from "../languageTabs";
import { useLanguageName } from "../catalog/useName";
import { UpdateFeedbackList } from "./feedback";

// <input type="datetime-local"> trabaja en hora local sin zona
const toLocalInput = (iso: string) => {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const FIELDS = ["title", "body"] as const;
type Field = (typeof FIELDS)[number];

// Textos de un campo de un cambio en los cinco idiomas, en el formato de los helpers de traducción
const fieldTexts = (change: EditorUpdateChange, field: Field): PartialTranslatedText =>
  Object.fromEntries(CONTENT_LANGUAGES.map((code) => [code, change.text[code]?.[field]]));

const changeConfig = (change: EditorUpdateChange | null) => [
  defineField({
    id: "title",
    type: "translatedText",
    currentValue: change ? fieldTexts(change, "title") : {},
    inputProps: { compact: true },
  }),
  defineField({
    id: "body",
    type: "translatedText",
    currentValue: change ? fieldTexts(change, "body") : {},
    inputProps: { compact: true, rows: 4 },
  }),
];

type ChangeConfig = ReturnType<typeof changeConfig>;

// Un cambio guardado tiene su id por key; uno nuevo (null), un texto
let newChanges = 0;
const createChange = (change: EditorUpdateChange | null) => ({
  key: change?.id ?? `new-${++newChanges}`,
  config: changeConfig(change),
});

const toForm = (update: EditorUpdate | null) => ({
  config: [
    // Fecha y hora locales (toLocalInput)
    defineField({
      id: "publishedAt",
      type: "text",
      currentValue: toLocalInput(update?.publishedAt ?? new Date().toISOString()),
      inputProps: {},
    }),
  ],
  groups: { changes: defineGroup({ createRow: createChange, initialRows: update?.changes ?? [null] }) },
});

type Values = FormValues<ReturnType<typeof toForm>["config"], ReturnType<typeof toForm>["groups"]>;

const getChanges = ({ changes }: Values) => changes;

const missingChangeLanguages = ({ title, body }: FormValues<ChangeConfig>) =>
  CONTENT_LANGUAGES.filter((code) => !title[code]?.trim() || !body[code]?.trim());

const ChangeFields = ({ form, lng }: { form: Form<ChangeConfig>; lng: ContentLanguage }) => {
  const { t } = useTranslation();
  const title = useField(form, "title");
  const body = useField(form, "body");

  return (
    <>
      <TranslatedInput
        value={title.value}
        onChange={title.onChange}
        inputProps={{ ...title.inputProps, lng, label: t("data:databaseEditors.updates.changeTitle") }}
      />
      <TranslatedInput
        value={body.value}
        onChange={body.onChange}
        inputProps={{ ...body.inputProps, lng, label: t("data:databaseEditors.updates.changeBody") }}
      />
    </>
  );
};

const EditorForm = ({
  update,
  onSaved,
  goBack,
}: {
  update: EditorUpdate | null;
  onSaved: (id: number) => void;
  goBack: () => void;
}) => {
  const { t } = useTranslation();
  const { add } = useNotification();
  const [lng, setLng] = useState<ContentLanguage>("es");
  const [initial] = useState(() => toForm(update));
  const { form, derivedState: changes } = useForm({ ...initial, calculateDerivedState: getChanges });
  const publishedAt = useField(form, "publishedAt");
  const { rows, addRow, removeRow } = useGroup(form, "changes");
  const [showMissing, setShowMissing] = useState(false);
  const saveMutation = useSaveEditorUpdate();
  const deleteMutation = useDeleteEditorUpdate();
  const translate = useTranslateText();
  const [translated, setTranslated] = useState<number | null>(null);
  const languageName = useLanguageName();

  // Idiomas con algún cambio incompleto
  const incomplete = CONTENT_LANGUAGES.filter((code) =>
    changes.some((c) => missingChangeLanguages(c.values).includes(code)),
  );

  const handleSave = () => {
    if (!changes.length || incomplete.length) {
      setShowMissing(true);
      return;
    }
    setShowMissing(false);
    saveMutation.mutate(
      {
        id: update?.id ?? null,
        publishedAt: new Date(publishedAt.value).toISOString(),
        changes: changes.map(({ key, values: { title, body } }) => ({
          id: typeof key === "number" ? key : null,
          text: Object.fromEntries(CONTENT_LANGUAGES.map((code) => [code, { title: title[code], body: body[code] }])),
        })),
        // Los que había al abrir la novedad y se han quitado
        deletedChangeIds: (initial.groups.changes.initialRows ?? []).flatMap((change) =>
          change && !changes.some(({ key }) => key === change.id) ? [change.id] : [],
        ),
      },
      { onSuccess: (id) => { add({ type: "success", message: "data:databaseEditors.updates.saved" }); onSaved(id); } },
    );
  };

  // Campos con algo escrito en algún idioma y algún idioma vacío
  const translatable = changes.flatMap(({ key, values }) =>
    FIELDS.flatMap((field) => {
      const source = sourceLanguage(values[field], lng);
      return source && missingLanguages(values[field]).length
        ? [{ id: `change:${key}:${field}`, text: values[field][source]!.trim(), source }]
        : [];
    }),
  );
  const hasSource = changes.some(({ values }) => FIELDS.some((field) => sourceLanguage(values[field], lng)));

  const handleTranslate = () => {
    if (!translatable.length) return;
    const items: TranslateRequestItem[] = translatable.map(({ id, text, source }) => ({ id, language: source, text }));
    setTranslated(null);
    translate.mutate(items, {
      onSuccess: (result) => {
        // Sobre lo escrito ahora, no lo de cuando se pulsó el botón
        let count = 0;
        for (const { key, form: row } of form.group("changes").getRows()) {
          for (const field of FIELDS) {
            const { text, filled } = fillMissingLanguages(row.getState()[field], result[`change:${key}:${field}`]);
            row.requestUpdate(field, text);
            count += filled;
          }
        }
        setTranslated(count);
      },
    });
  };

  const handleDelete = () => {
    if (!update || !window.confirm(t("data:databaseEditors.updates.deleteConfirm"))) return;
    deleteMutation.mutate(update.id, { onSuccess: goBack });
  };

  const busy = saveMutation.isPending || deleteMutation.isPending || translate.isPending;

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={goBack}
        className="inline-flex items-center gap-1 rounded-lg p-2 text-sm font-medium text-nutrition-green transition-colors hover:bg-white-green/60"
      >
        <ChevronLeft size={18} />
        {t("data:databaseEditors.updates.backToList")}
      </button>

      <div className={`${cardStyle} space-y-4 p-5`}>
        <label className="block space-y-1">
          <span className="text-sm font-medium text-text-title">{t("data:databaseEditors.updates.publishedAt")}</span>
          <input
            type="datetime-local"
            value={publishedAt.value}
            onChange={(e) => publishedAt.onChange(e.target.value)}
            className={`${fieldStyle} block`}
          />
        </label>

        <LanguageTabs lng={lng} onLng={setLng} isIncomplete={(code) => incomplete.includes(code)} />

        <ul className="space-y-4">
          {rows.map(({ key, form: row }, index) => (
            <li key={key} className="space-y-2 rounded-xl border border-nutrition-green/20 p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-text-title">
                  {t("data:databaseEditors.updates.change", { n: index + 1 })}
                </span>
                <button
                  type="button"
                  onClick={() => removeRow(key)}
                  disabled={translate.isPending}
                  aria-label={t("data:databaseEditors.updates.removeChange")}
                  className="rounded-md p-1 text-text-muted transition hover:bg-white-green/60 hover:text-red-700"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <ChangeFields form={row} lng={lng} />
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() => addRow(null)}
          className={`${secondaryButtonStyle} gap-1`}
        >
          <Plus size={16} />
          {t("data:databaseEditors.updates.addChange")}
        </button>

        {showMissing && (
          <p className="text-sm text-amber-800" role="alert">
            {!changes.length
              ? t("data:databaseEditors.updates.needChange")
              : `${t("data:databaseEditors.editor.languages.cannotSave")} ${t("data:databaseEditors.updates.missing", {
                  languages: incomplete.map(languageName).join(", "),
                })}`}
          </p>
        )}

        {translated !== null && (
          <p role="status" className="text-sm text-nutrition-green">
            {translated > 0
              ? t("data:databaseEditors.updates.translate.done", { count: translated })
              : t("data:databaseEditors.updates.translate.none")}
          </p>
        )}
        {!hasSource && <p className="text-sm text-text-muted">{t("data:databaseEditors.updates.translate.noSource")}</p>}

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleSave} disabled={busy} className={`${primaryButtonStyle} inline-flex items-center gap-2`}>
            {saveMutation.isPending && <Loader size={16} className="animate-spin" />}
            {t("data:databaseEditors.updates.save")}
          </button>
          <button type="button" onClick={handleTranslate} disabled={busy || !translatable.length} className={`${secondaryButtonStyle} gap-1`}>
            {translate.isPending ? <Loader size={16} className="animate-spin" /> : <Languages size={16} />}
            {translate.isPending ? t("data:databaseEditors.updates.translate.translating") : t("data:databaseEditors.updates.translate.button")}
          </button>
          <p className="basis-full text-xs text-text-muted">{t("data:databaseEditors.aiNotice")}</p>
          {update && (
            <button type="button" onClick={handleDelete} disabled={busy} className={`${secondaryButtonStyle} gap-1 text-red-700`}>
              <Trash2 size={16} />
              {t("data:databaseEditors.updates.delete")}
            </button>
          )}
        </div>
      </div>

      {update && <UpdateFeedbackList feedback={update.feedback} />}
    </div>
  );
};

// Una novedad (su id) o una nueva (null). Espera a la lista para tener los cambios guardados
export const UpdateEditor = ({
  updateId,
  onSaved,
  goBack,
}: {
  updateId: number | null;
  onSaved: (id: number) => void;
  goBack: () => void;
}) => {
  const { t } = useTranslation();
  const { data: updates, isLoading } = useEditorUpdates();
  const update = updates?.find((u) => u.id === updateId) ?? null;

  if (updateId !== null && !update) {
    return isLoading ? (
      <div className="flex items-center justify-center p-8 text-nutrition-green">
        <Loader className="animate-spin" />
      </div>
    ) : (
      <button
        type="button"
        onClick={goBack}
        aria-label={t("system:a11y.back")}
        className={secondaryButtonStyle}
      >
        <ChevronLeft size={16} aria-hidden="true" />
      </button>
    );
  }

  return <EditorForm update={update} onSaved={onSaved} goBack={goBack} />;
};
