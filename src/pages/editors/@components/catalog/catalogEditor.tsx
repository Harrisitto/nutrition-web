import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import { ChevronLeft, Loader } from "lucide-react";
import { primaryButtonStyle } from "@src/components/styles";
import { trimText, type ContentLanguage } from "@src/helpers/translatedText";
import { useNotification } from "@src/store/slices/notification/hook";
import {
  useCatalogUsage,
  useSaveCatalogItem,
  useTransitionCatalogItem,
  type CatalogKind,
  type EditorCatalogItem,
} from "@src/services/tanstack/data/editorCatalogs";
import { secondaryButtonStyle } from "../styles";
import { isHttpUrl, type CatalogDraft } from "./draft";
import { NameFields, TranslateButton, TranslationStatus } from "./name";
import { findSameName } from "./sameName";
import { SourceFields } from "./source";
import { contentStatusStyle } from "./status";
import { useLanguageName, useNameTranslation } from "./useName";

const errorMessage = (error: unknown, kind: CatalogKind, t: TFunction) => {
  const { code, message } = (error ?? {}) as { code?: string; message?: string };
  // 22023: fuente sin nombre
  if (code === "23514" || (kind === "sources" && code === "22023")) return t(`data:databaseEditors.catalog.${kind}.invalid`);
  if (code === "42501") return t("data:databaseEditors.catalog.errors.forbidden");
  return message ?? String(error);
};

// Una unidad, un estado de pesaje, un método o una fuente (id) o uno nuevo (null): datos, publicar, retirar y asignar
export const CatalogEditor = ({
  kind,
  id,
  item,
  items,
  draft,
  onDraft,
  dirty,
  assigned,
  fullMessage,
  onCreated,
  onAssign,
  goBack,
}: {
  kind: CatalogKind;
  id: number | null;
  item: EditorCatalogItem | null;
  items: EditorCatalogItem[];
  draft: CatalogDraft;
  onDraft: Dispatch<SetStateAction<CatalogDraft>>;
  dirty: boolean;
  assigned: boolean;
  fullMessage?: string;
  onCreated: (id: number) => void;
  onAssign: (id: number) => void;
  goBack: () => void;
}) => {
  const { t } = useTranslation();
  const { add } = useNotification();
  const [lng, setLng] = useState<ContentLanguage>("es");
  const [error, setError] = useState<string | null>(null);
  const [showMissing, setShowMissing] = useState(false);
  const save = useSaveCatalogItem();
  const transition = useTransitionCatalogItem();
  const usage = useCatalogUsage(kind, id);
  // Las fuentes no tienen idiomas: no se usa
  const translation = useNameTranslation({
    name: draft.translated,
    lng,
    onChange: (translated) => onDraft((prev) => ({ ...prev, translated })),
    onStart: () => setError(null),
  });
  const languageName = useLanguageName();
  const inputRef = useRef<HTMLInputElement>(null);
  const text = `data:databaseEditors.catalog.${kind}`;
  const full = !!fullMessage;

  // Los botones se desactivan o desaparecen al usarlos: sin esto el foco saldría de la ventana y Esc no la cerraría
  const keepFocus = () => inputRef.current?.focus();

  const isSource = kind === "sources";
  const sourceName = draft.plain.trim();
  const sourceUrl = draft.url.trim();
  const nameError = isSource && !sourceName;
  const urlError = isSource && sourceUrl !== "" && !isHttpUrl(sourceUrl);
  const missing = isSource ? [] : translation.missing;

  // El nombre que no se debe repetir: el de la fuente o el español
  const duplicate = findSameName(items, id, isSource ? sourceName : draft.translated.es, (other) =>
    "url" in other ? other.name : other.fullName.es,
  );

  const onSave = () => {
    setError(null);
    if (missing.length || nameError || urlError) {
      setShowMissing(true);
      return;
    }
    setShowMissing(false);
    keepFocus();
    const name = trimText(draft.translated);
    const url = sourceUrl || null;
    const saved: CatalogDraft = isSource ? { ...draft, plain: sourceName, url: sourceUrl } : { ...draft, translated: name };
    save.mutate(
      kind === "sources" ? { kind, id, name: sourceName, url } : { kind, id, name },
      {
        onSuccess: (savedId) => {
          add({ type: "success", message: `${text}.saved` });
          // Lo escrito mientras se guardaba se queda, como cambio sin guardar
          onDraft((prev) => (prev === draft ? saved : prev));
          translation.reset();
          onCreated(savedId);
        },
        onError: (e) => setError(errorMessage(e, kind, t)),
      },
    );
  };

  const changeStatus = (to: "published" | "retired") => {
    if (id === null) return;
    setError(null);
    keepFocus();
    transition.mutate(
      { kind, id, to },
      {
        onSuccess: () => add({ type: "success", message: `${text}.${to === "published" ? "publishedOk" : "retiredOk"}` }),
        onError: (e) => setError(errorMessage(e, kind, t)),
      },
    );
  };

  const onPublish = () => {
    if (window.confirm(t(`${text}.publishConfirm`))) changeStatus("published");
  };

  const onRetire = () => {
    if (window.confirm(t(`${text}.retireConfirm`, { count: usage.data ?? 0 }))) changeStatus("retired");
  };

  const busy = save.isPending || transition.isPending || translation.pending;
  const back = (
    <button
      type="button"
      onClick={goBack}
      className="inline-flex items-center gap-1 rounded-lg p-2 text-sm font-medium text-nutrition-green transition-colors hover:bg-white-green/60"
    >
      <ChevronLeft size={18} />
      {t("data:databaseEditors.ingredients.backToList")}
    </button>
  );

  if (id !== null && !item) {
    return (
      <div className="space-y-2">
        {back}
        <p className="text-sm text-red-700" role="alert">
          {t("data:databaseEditors.catalog.loadError")}
        </p>
      </div>
    );
  }

  const header = (
    <div className="flex flex-wrap items-center gap-2">
      {item ? (
        <>
          {"symbol" in item && item.symbol && <span className="text-xs text-text-muted">{item.symbol}</span>}
          <span className={contentStatusStyle[item.status]}>{t(`${text}.status.${item.status}`)}</span>
        </>
      ) : (
        <span className="text-sm font-semibold text-text-title">{t(`${text}.newTitle`)}</span>
      )}
    </div>
  );

  return (
    <div className="space-y-3">
      {back}
      {isSource ? (
        <SourceFields
          draft={draft}
          onChange={onDraft}
          nameError={showMissing && nameError}
          urlError={showMissing && urlError}
          savedUrl={item && "url" in item ? item.url : null}
          inputRef={inputRef}
        >
          {header}
        </SourceFields>
      ) : (
        <NameFields
          name={draft.translated}
          lng={lng}
          onLng={setLng}
          onChange={(translated) => onDraft({ ...draft, translated })}
          inputRef={inputRef}
          autoFocus
        >
          {header}
        </NameFields>
      )}
      {duplicate && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {t(`${text}.duplicateName`, { name: duplicate.name })}
        </p>
      )}
      {usage.isError && item?.status === "published" && (
        <p className="text-sm text-red-700" role="alert">
          {t(`${text}.usageError`)}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {t("data:databaseEditors.editor.error", { message: error })}
        </p>
      )}
      {showMissing && missing.length > 0 && (
        <p role="alert" className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {t("data:databaseEditors.ingredients.editor.missingName", {
            languages: missing.map(languageName).join(", "),
          })}
        </p>
      )}
      {item?.status === "published" && !assigned && fullMessage && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{fullMessage}</p>
      )}
      {!isSource && <TranslationStatus translation={translation} />}
      <div className="flex flex-wrap justify-end gap-2">
        {!isSource && (
          <TranslateButton
            translation={{
              ...translation,
              run: () => {
                keepFocus();
                translation.run();
              },
            }}
            disabled={busy}
          />
        )}
        {(item?.status === "draft" || item?.status === "retired") && (
          <button type="button" onClick={onPublish} disabled={busy || dirty} className={secondaryButtonStyle}>
            {t("data:databaseEditors.ingredients.editor.publish")}
          </button>
        )}
        {item?.status === "published" && (
          <button
            type="button"
            onClick={onRetire}
            // La confirmación dice cuántos lo usan
            disabled={busy || dirty || usage.isFetching || usage.data === undefined}
            className={secondaryButtonStyle}
          >
            {t("data:databaseEditors.ingredients.editor.retire")}
          </button>
        )}
        {item?.status === "published" &&
          (assigned ? (
            <span className="self-center text-xs font-semibold text-nutrition-green">{t(`${text}.assigned`)}</span>
          ) : (
            <button type="button" onClick={() => onAssign(item.id)} disabled={busy || dirty || full} className={secondaryButtonStyle}>
              {t("data:databaseEditors.catalog.assign")}
            </button>
          ))}
        <button type="button" onClick={onSave} disabled={busy || !dirty} className={primaryButtonStyle}>
          {save.isPending && <Loader size={16} className="animate-spin" />}
          {save.isPending
            ? t("data:databaseEditors.ingredients.editor.saving")
            : t("data:databaseEditors.ingredients.editor.save")}
        </button>
      </div>
    </div>
  );
};
