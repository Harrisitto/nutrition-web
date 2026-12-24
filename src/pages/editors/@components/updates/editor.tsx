import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, Check, ChevronLeft, Languages, Loader, Plus, Trash2 } from "lucide-react";
import { cardStyle, primaryButtonStyle } from "@src/components/styles";
import { useNotification } from "@src/store/slices/notification/hook";
import { CONTENT_LANGUAGES, missingLanguages, type ContentLanguage } from "@src/helpers/translatedText";
import { useTranslateText, type TranslateRequestItem } from "@src/services/tanstack/data/editorTranslate";
import {
  missingChangeLanguages,
  useDeleteEditorUpdate,
  useEditorUpdates,
  useSaveEditorUpdate,
  type DraftChange,
  type EditorUpdate,
} from "@src/services/tanstack/data/editorUpdates";
import { fieldStyle, secondaryButtonStyle } from "../styles";
import { UpdateFeedbackList } from "./feedback";

// <input type="datetime-local"> trabaja en hora local sin zona
const toLocalInput = (iso: string) => {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const FIELDS = ["title", "body"] as const;
type Field = (typeof FIELDS)[number];

// Textos de un campo de un cambio en los cinco idiomas, en el formato de los helpers de traducción
const fieldTexts = (change: DraftChange, field: Field) =>
  Object.fromEntries(CONTENT_LANGUAGES.map((code) => [code, change.text[code]?.[field]]));

// Idioma de origen: el activo si lo tiene; si no, el primero de CONTENT_LANGUAGES que lo tenga
const sourceLanguage = (texts: Partial<Record<ContentLanguage, string>>, active: ContentLanguage) =>
  [active, ...CONTENT_LANGUAGES].find((code) => texts[code]?.trim());

const emptyChange = (): DraftChange => ({ id: null, text: {} });

const EditorForm = ({
  update,
  onSaved,
  goBack,
}: {
  update: EditorUpdate | null;
  onSaved: (id: number) => void;
  goBack: () => void;
}) => {
  const { t, i18n } = useTranslation();
  const { add } = useNotification();
  const [lng, setLng] = useState<ContentLanguage>("es");
  const [publishedAt, setPublishedAt] = useState(toLocalInput(update?.publishedAt ?? new Date().toISOString()));
  const [changes, setChanges] = useState<DraftChange[]>(update?.changes.map((c) => ({ ...c })) ?? [emptyChange()]);
  const [deletedChangeIds, setDeletedChangeIds] = useState<number[]>([]);
  const [showMissing, setShowMissing] = useState(false);
  const saveMutation = useSaveEditorUpdate();
  const deleteMutation = useDeleteEditorUpdate();
  const translate = useTranslateText();
  const [translated, setTranslated] = useState<number | null>(null);
  // Estado actual para aplicar la respuesta sin usar el de cuando se pulsó el botón
  const changesRef = useRef(changes);
  changesRef.current = changes;

  const languageName = useMemo(() => {
    const names = new Intl.DisplayNames([i18n.language], { type: "language" });
    return (code: ContentLanguage) => names.of(code) ?? code;
  }, [i18n.language]);

  // Idiomas con algún cambio incompleto
  const incomplete = CONTENT_LANGUAGES.filter((code) =>
    changes.some((c) => missingChangeLanguages(c.text).includes(code)),
  );

  const setField = (index: number, field: "title" | "body", value: string) =>
    setChanges((prev) =>
      prev.map((c, i) =>
        i === index ? { ...c, text: { ...c.text, [lng]: { ...c.text[lng], [field]: value } } } : c,
      ),
    );

  const removeChange = (index: number) => {
    const removed = changes[index];
    if (removed.id !== null) setDeletedChangeIds((prev) => [...prev, removed.id!]);
    setChanges((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    if (!changes.length || incomplete.length) {
      setShowMissing(true);
      return;
    }
    setShowMissing(false);
    saveMutation.mutate(
      { id: update?.id ?? null, publishedAt: new Date(publishedAt).toISOString(), changes, deletedChangeIds },
      { onSuccess: (id) => { add({ type: "success", message: "data:databaseEditors.updates.saved" }); onSaved(id); } },
    );
  };

  // Campos con algo escrito en algún idioma y algún idioma vacío
  const translatable = changes.flatMap((change, index) =>
    FIELDS.flatMap((field) => {
      const texts = fieldTexts(change, field);
      const source = sourceLanguage(texts, lng);
      return source && missingLanguages(texts).length ? [{ id: `change:${index}:${field}`, text: texts[source]!.trim(), source }] : [];
    }),
  );
  const hasSource = changes.some((change) => FIELDS.some((field) => sourceLanguage(fieldTexts(change, field), lng)));

  const handleTranslate = () => {
    if (!translatable.length) return;
    const items: TranslateRequestItem[] = translatable.map(({ id, text, source }) => ({ id, language: source, text }));
    setTranslated(null);
    translate.mutate(items, {
      onSuccess: (result) => {
        // Solo se rellenan los idiomas que siguen vacíos: nunca se pisa texto
        const current = changesRef.current;
        let filled = 0;
        const next = current.map((change, index) => {
          const text = { ...change.text };
          for (const field of FIELDS) {
            const translations = result[`change:${index}:${field}`];
            for (const code of missingLanguages(fieldTexts(change, field))) {
              const value = translations?.[code];
              if (value?.trim()) {
                text[code] = { ...text[code], [field]: value };
                filled++;
              }
            }
          }
          return { ...change, text };
        });
        setChanges(next);
        setTranslated(filled);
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
            value={publishedAt}
            onChange={(e) => setPublishedAt(e.target.value)}
            className={`${fieldStyle} block`}
          />
        </label>

        <div role="tablist" aria-label={t("data:databaseEditors.editor.languages.label")} className="flex flex-wrap gap-1 rounded-xl bg-white-green/60 p-1">
          {CONTENT_LANGUAGES.map((code) => {
            const selected = code === lng;
            const warn = incomplete.includes(code);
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

        <ul className="space-y-4">
          {changes.map((change, index) => (
            <li key={change.id ?? `new-${index}`} className="space-y-2 rounded-xl border border-nutrition-green/20 p-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-text-title">
                  {t("data:databaseEditors.updates.change", { n: index + 1 })}
                </span>
                <button
                  type="button"
                  onClick={() => removeChange(index)}
                  disabled={translate.isPending}
                  aria-label={t("data:databaseEditors.updates.removeChange")}
                  className="rounded-md p-1 text-text-muted transition hover:bg-white-green/60 hover:text-red-700"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <input
                type="text"
                lang={lng}
                value={change.text[lng]?.title ?? ""}
                onChange={(e) => setField(index, "title", e.target.value)}
                placeholder={t("data:databaseEditors.updates.changeTitle")}
                aria-label={t("data:databaseEditors.updates.changeTitle")}
                className={`${fieldStyle} w-full`}
              />
              <textarea
                lang={lng}
                rows={4}
                value={change.text[lng]?.body ?? ""}
                onChange={(e) => setField(index, "body", e.target.value)}
                placeholder={t("data:databaseEditors.updates.changeBody")}
                aria-label={t("data:databaseEditors.updates.changeBody")}
                className={`${fieldStyle} w-full`}
              />
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() => setChanges((prev) => [...prev, emptyChange()])}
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
