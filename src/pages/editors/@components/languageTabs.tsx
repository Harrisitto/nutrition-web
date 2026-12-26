import { useTranslation } from "react-i18next";
import { AlertTriangle, Check } from "lucide-react";
import { CONTENT_LANGUAGES, type ContentLanguage } from "@src/helpers/translatedText";
import { useLanguageName } from "./catalog/useName";

/** Pestañas de los idiomas del contenido, con un icono según esté completo o no */
export const LanguageTabs = ({
  lng,
  onLng,
  isIncomplete,
}: {
  lng: ContentLanguage;
  onLng: (lng: ContentLanguage) => void;
  isIncomplete: (code: ContentLanguage) => boolean;
}) => {
  const { t } = useTranslation();
  const languageName = useLanguageName();

  return (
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
            {isIncomplete(code) ? (
              <AlertTriangle size={14} className="text-amber-700" aria-label={t("data:databaseEditors.editor.languages.incomplete")} />
            ) : (
              <Check size={14} className="text-nutrition-green" aria-label={t("data:databaseEditors.editor.languages.complete")} />
            )}
          </button>
        );
      })}
    </div>
  );
};
