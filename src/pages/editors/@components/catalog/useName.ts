import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  missingLanguages,
  sourceLanguage,
  type ContentLanguage,
  type PartialTranslatedText,
} from "@src/helpers/translatedText";
import { useTranslateText } from "@src/services/tanstack/data/editorTranslate";

export const useLanguageName = () => {
  const { i18n } = useTranslation();
  return useMemo(() => {
    const names = new Intl.DisplayNames([i18n.language], { type: "language" });
    return (code: ContentLanguage) => names.of(code) ?? code;
  }, [i18n.language]);
};

/** «Generar traducciones»: rellena solo los idiomas vacíos, sin guardar */
export const useNameTranslation = ({
  name,
  lng,
  onChange,
  onStart,
}: {
  name: PartialTranslatedText;
  lng: ContentLanguage;
  onChange: (name: PartialTranslatedText) => void;
  onStart: () => void;
}) => {
  // Idiomas rellenados por la última traducción
  const [translated, setTranslated] = useState<number | null>(null);
  const translate = useTranslateText();
  // Nombre actual para aplicar la traducción sin usar el de cuando se pulsó el botón
  const nameRef = useRef(name);
  nameRef.current = name;
  const source = sourceLanguage(name, lng);

  const run = () => {
    if (!source) return;
    onStart();
    setTranslated(null);
    translate.mutate([{ id: "name", language: source, text: name[source]!.trim() }], {
      onSuccess: (result) => {
        // Solo se rellenan los idiomas que siguen vacíos: nunca se pisa texto
        const next = { ...nameRef.current };
        let filled = 0;
        for (const code of missingLanguages(nameRef.current)) {
          const value = result.name?.[code];
          if (value?.trim()) {
            next[code] = value;
            filled++;
          }
        }
        onChange(next);
        setTranslated(filled);
      },
    });
  };

  return {
    missing: missingLanguages(name),
    source,
    translated,
    pending: translate.isPending,
    run,
    reset: () => setTranslated(null),
  };
};

export type NameTranslation = ReturnType<typeof useNameTranslation>;
