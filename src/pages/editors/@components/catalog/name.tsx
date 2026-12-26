import type { ReactNode, Ref } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, Check, Languages, Loader } from "lucide-react";
import {
  CONTENT_LANGUAGES,
  missingLanguages,
  type ContentLanguage,
  type PartialTranslatedText,
} from "@src/helpers/translatedText";
import { fieldStyle, secondaryButtonStyle } from "../styles";
import { useLanguageName, type NameTranslation } from "./useName";

// Nombre en los cinco idiomas, común al ingrediente, las unidades, los estados de pesaje y los métodos de cocinado

/** Pestañas por idioma, con un icono según tenga nombre, y el nombre en el activo. `children`, entre medias */
export const NameFields = ({
  name,
  lng,
  onLng,
  onChange,
  inputRef,
  autoFocus,
  children,
}: {
  name: PartialTranslatedText;
  lng: ContentLanguage;
  onLng: (lng: ContentLanguage) => void;
  onChange: (name: PartialTranslatedText) => void;
  inputRef?: Ref<HTMLInputElement>;
  autoFocus?: boolean;
  children?: ReactNode;
}) => {
  const { t } = useTranslation();
  const languageName = useLanguageName();
  const missing = missingLanguages(name);

  return (
    <>
      <div role="tablist" aria-label={t("data:databaseEditors.editor.languages.label")} className="flex flex-wrap gap-1 rounded-xl bg-white-green/60 p-1">
        {CONTENT_LANGUAGES.map((code) => {
          const selected = code === lng;
          return (
            <button
              key={code}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onLng(code)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium capitalize transition ${
                selected ? "bg-white text-dark-green shadow-sm" : "text-text-muted hover:text-dark-green"
              }`}
            >
              {languageName(code)}
              {missing.includes(code) ? (
                <AlertTriangle size={14} className="text-amber-700" aria-label={t("data:databaseEditors.editor.languages.incomplete")} />
              ) : (
                <Check size={14} className="text-nutrition-green" aria-label={t("data:databaseEditors.editor.languages.complete")} />
              )}
            </button>
          );
        })}
      </div>

      {children}

      <label className="block space-y-1">
        <span className="text-sm font-medium text-text-title">{t("data:databaseEditors.ingredients.editor.name")}</span>
        <input
          ref={inputRef}
          type="text"
          autoFocus={autoFocus}
          lang={lng}
          value={name[lng] ?? ""}
          onChange={(e) => onChange({ ...name, [lng]: e.target.value })}
          className={`${fieldStyle} w-full`}
        />
      </label>
    </>
  );
};

/** Resultado de la última traducción y, si faltan idiomas, cómo generarlos */
export const TranslationStatus = ({ translation }: { translation: NameTranslation }) => {
  const { t } = useTranslation();
  const { translated, missing, source } = translation;

  return (
    <>
      {translated !== null && (
        <p role="status" className="text-sm text-nutrition-green">
          {translated > 0
            ? t("data:databaseEditors.ingredients.editor.translate.done", { count: translated })
            : t("data:databaseEditors.ingredients.editor.translate.none")}
        </p>
      )}
      {missing.length > 0 && (
        <>
          <p className="text-xs text-text-muted">{t("data:databaseEditors.aiNotice")}</p>
          <p className="text-sm text-text-muted">
            {source
              ? t("data:databaseEditors.ingredients.editor.translate.help")
              : t("data:databaseEditors.ingredients.editor.translate.noSource")}
          </p>
        </>
      )}
    </>
  );
};

export const TranslateButton = ({ translation, disabled }: { translation: NameTranslation; disabled: boolean }) => {
  const { t } = useTranslation();
  if (!translation.missing.length) return null;

  return (
    <button type="button" onClick={translation.run} disabled={disabled || !translation.source} className={secondaryButtonStyle}>
      {translation.pending ? <Loader size={16} className="animate-spin" /> : <Languages size={16} />}
      {translation.pending
        ? t("data:databaseEditors.ingredients.editor.translate.translating")
        : t("data:databaseEditors.ingredients.editor.translate.button")}
    </button>
  );
};
