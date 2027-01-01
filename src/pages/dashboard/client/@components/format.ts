import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import FromDate from "@src/helpers/dates";
import { useLanguageCode } from "@src/hooks/helpers/language";

/** Números y fechas en el idioma de la web */
export const useFormat = () => {
  const language = useLanguageCode();
  const { t } = useTranslation();

  return useMemo(() => {
    const number = (value: number, maxDecimals = 0, minDecimals = 0) =>
      // Sin "-0" cuando el redondeo deja un cero negativo
      (Number(value.toFixed(maxDecimals)) || 0).toLocaleString(language, {
        maximumFractionDigits: maxDecimals,
        minimumFractionDigits: minDecimals,
      });

    return {
      number,
      /** Siempre con esos decimales, para que cuadren en columna */
      fixed: (value: number, decimals: number) => number(value, decimals, decimals),
      /** Con el signo delante también si es positivo */
      signed: (value: number, decimals = 0) =>
        `${value > 0 ? "+" : ""}${number(value, decimals, decimals)}`,
      /** «1,4 a 1,8», o un solo número si los dos se leen igual */
      range: (low: number, high: number, maxDecimals = 0) => {
        const from = number(low, maxDecimals);
        const to = number(high, maxDecimals);
        return from === to ? from : t("data:clientPage.range", { low: from, high: to });
      },
      /** "YYYY-MM-DD" como fecha corta */
      date: (value: string) => new FromDate(value).toLocaleDateString(language),
      /** Sin el año, para las semanas */
      dayMonth: (value: string) =>
        new FromDate(value).toLocaleDateString(language, { day: "numeric", month: "numeric" }),
      /** «21–27 de diciembre» */
      dateRange: (start: string, end: string) =>
        new Intl.DateTimeFormat(language, { day: "numeric", month: "long" }).formatRange(
          new FromDate(start),
          new FromDate(end),
        ),
      decimalSeparator: language === "en" ? "." : ",",
    };
  }, [language, t]);
};
