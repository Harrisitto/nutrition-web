import { useId, type ReactNode, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { fieldStyle } from "../styles";
import { isHttpUrl, type CatalogDraft } from "./draft";

/** El enlace de una fuente: se abre en otra pestaña si es http(s); si no, solo el texto */
export const SourceLink = ({ url }: { url: string }) =>
  isHttpUrl(url) ? (
    <a href={url} target="_blank" rel="noopener noreferrer" className="block break-all text-xs text-text-muted underline">
      {url}
    </a>
  ) : (
    <span className="block break-all text-xs text-text-muted">{url}</span>
  );

/** Nombre (texto sin idiomas) y enlace opcional de una fuente. `children`, encima */
export const SourceFields = ({
  draft,
  onChange,
  nameError,
  urlError,
  savedUrl,
  inputRef,
  children,
}: {
  draft: CatalogDraft;
  onChange: (draft: CatalogDraft) => void;
  nameError: boolean;
  urlError: boolean;
  savedUrl: string | null;
  inputRef?: Ref<HTMLInputElement>;
  children?: ReactNode;
}) => {
  const { t } = useTranslation();
  const nameErrorId = useId();
  const urlErrorId = useId();

  return (
    <>
      {children}
      <div className="space-y-1">
        <label className="block space-y-1">
          <span className="text-sm font-medium text-text-title">{t("data:databaseEditors.ingredients.editor.name")}</span>
          <input
            ref={inputRef}
            type="text"
            autoFocus
            value={draft.plain}
            onChange={(e) => onChange({ ...draft, plain: e.target.value })}
            aria-invalid={nameError}
            aria-describedby={nameError ? nameErrorId : undefined}
            className={`${fieldStyle} w-full`}
          />
        </label>
        {nameError && (
          <p id={nameErrorId} role="alert" className="text-sm text-amber-800">
            {t("data:databaseEditors.catalog.sources.nameRequired")}
          </p>
        )}
      </div>
      <div className="space-y-1">
        <label className="block space-y-1">
          <span className="text-sm font-medium text-text-title">{t("data:databaseEditors.catalog.sources.link")}</span>
          <input
            type="url"
            value={draft.url}
            onChange={(e) => onChange({ ...draft, url: e.target.value })}
            aria-invalid={urlError}
            aria-describedby={urlError ? urlErrorId : undefined}
            className={`${fieldStyle} w-full`}
          />
        </label>
        {urlError && (
          <p id={urlErrorId} role="alert" className="text-sm text-amber-800">
            {t("data:databaseEditors.catalog.sources.linkInvalid")}
          </p>
        )}
        {savedUrl && isHttpUrl(savedUrl) && <SourceLink url={savedUrl} />}
      </div>
    </>
  );
};
