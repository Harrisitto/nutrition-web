import useForm from "@src/hooks/form";
import {
  ValidateMaxLength,
  ValidateMinValue,
  ValidateStringRequired,
} from "@src/hooks/form/service/validate";
import { defineField } from "@src/hooks/form/types";
import { createContext, useContext, useMemo } from "react";
import { useTranslation } from "react-i18next";

export const fieldIds = {
  point: "point",
  inDays: "inDays",
} as const;

const createPointField = () =>
  defineField({
    id: fieldIds.point,
    type: "text",
    currentValue: "",
    validation: [
      (value) => ValidateStringRequired(value),
      (value) => ValidateMaxLength(value, 200),
    ],
    inputProps: {
      label: "forms:appointmentThemes.fields.point", // text inputs translate their label
      placeholder: "...",
    },
  });

const createInDaysField = (label: string) =>
  defineField({
    id: fieldIds.inDays,
    type: "numeric",
    currentValue: "",
    validation: [
      (value) => (value === "" ? "system:form.required" : ""),
      (value) => (typeof value === "number" ? ValidateMinValue(value, 0) : ""),
    ],
    inputProps: {
      label, // numeric inputs render the label as is, so it arrives translated
    },
  });

const useConfig = () => {
  const { t } = useTranslation();

  return useMemo(
    () =>
      [
        createPointField(),
        createInDaysField(t("forms:appointmentThemes.fields.inDays")),
      ],
    [t],
  );
};

export const useNewPointForm = () => {
  const config = useConfig();
  return useForm({ config });
};

export const Context = createContext<ReturnType<typeof useNewPointForm> | null>(null);

export const useContextNewPointForm = () => {
  const formData = useContext(Context);
  if (!formData) {
    throw new Error("useContextNewPointForm must be used within a NewPoint Context provider");
  }
  return formData;
};
