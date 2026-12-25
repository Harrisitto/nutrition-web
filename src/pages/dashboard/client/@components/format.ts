import { useMemo } from "react";
import FromDate from "@src/helpers/dates";
import { useLanguageCode } from "@src/hooks/helpers/language";

/** Números y fechas en el idioma de la web */
export const useFormat = () => {
  const language = useLanguageCode();

  return useMemo(() => {
    const number = (value: number, maxDecimals = 0) =>
      // Sin "-0" cuando el redondeo deja un cero negativo
      (Number(value.toFixed(maxDecimals)) || 0).toLocaleString(language, {
        maximumFractionDigits: maxDecimals,
      });

    return {
      number,
      /** Con el signo delante también si es positivo */
      signed: (value: number) => `${value > 0 ? "+" : ""}${number(value)}`,
      /** "YYYY-MM-DD" como fecha corta */
      date: (value: string) => new FromDate(value).toLocaleDateString(language),
      decimalSeparator: language === "en" ? "." : ",",
    };
  }, [language]);
};
