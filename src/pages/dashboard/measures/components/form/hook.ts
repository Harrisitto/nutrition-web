import FromDate from "@src/helpers/dates";
import useForm from "@src/hooks/form";
import createFormContext from "@src/hooks/form/createFormContext";
import { defineField } from "@src/hooks/form/types";
import { useFetchAllMeasures } from "@src/services/tanstack/user/measures";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

type MeasureType = NonNullable<
  ReturnType<typeof useFetchAllMeasures>["data"]
>[number];

export const fieldIds = {
  date: "date",
  selectMeasure: "choose-measure",
  measure: {
    generateId: (measureId: number) => `measure-${measureId}` as const,
    parseId: (id: string) => {
      const prefix = "measure-";
      if (!id.startsWith(prefix)) return null;
      const measureIdStr = id.slice(prefix.length);
      const measureId = parseInt(measureIdStr, 10);
      return isNaN(measureId) ? null : measureId;
    },
  },
} as const;

const createDateField = (label: string) =>
  defineField({
    id: fieldIds.date,
    type: "date",
    currentValue: new FromDate().save(),
    inputProps: {
      label,
    },
    explanation: "",
    isHidden: false,
  });

const createMeasureField = (measure: MeasureType) => {
  return defineField({
    id: fieldIds.measure.generateId(measure.id),
    type: "numeric",
    currentValue: "",
    inputProps: {
      label: `${measure.name} ${measure.units || ""}`,
    },
    explanation: measure.description,
    isHidden: true,
  });
};

const createSelectMeasureField = (label: string, measures: MeasureType[]) => {
  const options = measures.map((measure) => ({
    label: measure.name,
    value: measure.id.toString(),
  }));

  const emptyOption = {
    label: " - ",
    value: "",
  };

  return defineField({
    id: fieldIds.selectMeasure,
    type: "selectOne",
    currentValue: "",
    inputProps: {
      label,
      options: [emptyOption, ...options],
    },
    controllers: [
      {
        subscribedIds: [
          fieldIds.selectMeasure,
          ...measures.map((measure) => fieldIds.measure.generateId(measure.id)),
        ],
        update: (...ids) => {
          const [s, ...m] = ids;
          const selectedMeasureId = s.currentValue;
          return m.map((value) => {
            const measureId = fieldIds.measure.parseId(value.id);
            if (measureId === null) return value;
            return {
              ...value,
              isHidden: measureId.toString() !== selectedMeasureId,
            };
          });
        },
      },
    ],
    validation: [
      (value) => {
        if (typeof value !== "string" || value === "") return "";
        return measures.some((measure) => measure.id.toString() === value)
          ? ""
          : "system:messages.error";
      },
    ],
  });
};

const useConfig = () => {
  const measures = useFetchAllMeasures();
  const { t } = useTranslation();

  // useForm recrea el Form cuando cambia la config: sin memo se perderían los datos en cada render
  return useMemo(() => {
    const dateField = createDateField(t("forms:measures.fields.date"));
    if (!measures.data) return [dateField];
    return [
      dateField,
      createSelectMeasureField(
        t("forms:measures.fields.selectMeasure"),
        measures.data,
      ),
      ...measures.data.map(createMeasureField),
    ];
  }, [measures.data, t]);
};

const useMeasuresForm = () => {
  const config = useConfig();

  const form = useForm({
    config,
  });

  return form;
};

export const {
  Provider: MeasuresFormProvider,
  useFormContext: useContextMeasuresForm,
} = createFormContext(useMeasuresForm);
