import { memo } from "react";
import { useTranslation } from "react-i18next";
import { Form } from "../class";
import InputComponent from "@src/components/input";
import InputSelectRecipeType from "@src/components/shared/recipeTypes/input";
import type { FormFieldUpdate, KeyofInputTypes } from "../types";

/** Atributos ARIA que Field pasa al control de cada campo (error asociado) */
export type FieldAriaProps = Pick<
  React.AriaAttributes,
  "aria-invalid" | "aria-describedby" | "aria-required"
>;

const SwitchField = ({
  field,
  form,
  id,
  aria,
}: {
  field: FormFieldUpdate<KeyofInputTypes> | null;
  form: Form;
  id: string;
  aria?: FieldAriaProps;
}) => {
  const { t } = useTranslation();
  switch (field?.type) {
    case undefined:
      return null;
    case "text": {
      const thisField = field as FormFieldUpdate<'text'>;
      return (
        <InputComponent.Text.SingleLine
          label={t(thisField.inputProps?.label ?? "")}
          {...aria}
          value={thisField.currentValue}
          onChange={(newValue) => {
            form.requestUpdate(id, newValue.target.value);
          }}
        />
      );
    }
    case "textarea": {
      const thisField = field as FormFieldUpdate<'textarea'>;
      return (
        <InputComponent.Text.MultiLine
          label={t(thisField.inputProps?.label ?? "")}
          {...aria}
          value={thisField.currentValue}
          onChange={(newValue) => {
            form.requestUpdate(id, newValue.target.value);
          }}
        />
      );
    }
    case "selectOne": {
      const thisField = field as FormFieldUpdate<"selectOne">;
      return (
        <InputComponent.Select.One
          label={thisField.inputProps?.label ?? ""}
          {...aria}
          value={thisField.currentValue}
          options={thisField.inputProps?.options ?? []}
          onChange={(newValue) => {
            form.requestUpdate(id, newValue.value);
          }}
        />
      );
    }
    case "recipeType": {
      const thisField = field as FormFieldUpdate<"recipeType">;
      return (
        <InputSelectRecipeType
          label={thisField.inputProps?.label}
          recipeTypeId={thisField.currentValue ?? null}
          mealId={thisField.inputProps?.mealId}
          scoreByClient={thisField.inputProps?.scoreByClient}
          onChange={(recipeTypeId) => {
            form.requestUpdate(id, recipeTypeId);
          }}
        />
      );
    }
    case "numeric": {
      const thisField = field as FormFieldUpdate<"numeric">;
      return (
        <InputComponent.Numeric
          label={thisField.inputProps?.label ?? ""}
          {...aria}
          value={thisField.currentValue === null ? "" : thisField.currentValue}
          onChange={(newValue) => {
            const parsedValue = parseFloat(newValue.target.value);
            if (!isNaN(parsedValue)) {
              form.requestUpdate(id, parsedValue);
            } else {
              form.requestUpdate(id, null);
            }
          }}
        />
      );
    }
    case "date": {
      const thisField = field as FormFieldUpdate<"date">;
      return (
        <InputComponent.Date.SingleDate
          label={thisField.inputProps?.label ?? ""}
          {...aria}
          value={thisField.currentValue}
          onChange={(newValue) => {
            form.requestUpdate(id, newValue);
          }}
        />
      );
    }
    case "time": {
      const thisField = field as FormFieldUpdate<"time">;
      return (
        <InputComponent.Date.SingleTime
          label={thisField.inputProps?.label ?? ""}
          {...aria}
          value={thisField.currentValue}
          onChange={(newValue) => {
            form.requestUpdate(id, newValue);
          }}
        />
      );
    }
    case "dateRange": {
      const thisField = field as FormFieldUpdate<"dateRange">;
      return (
        <InputComponent.Date.RangeDate
          label={thisField.inputProps?.label ?? ""}
          {...aria}
          value={thisField.currentValue}
          onChange={(startDate, endDate) => {
            form.requestUpdate(id, { startDate, endDate });
          }}
        />
      );
    }
    case "file": {
      const thisField = field as FormFieldUpdate<"file">;
      return (
        <InputComponent.File
          label={t(thisField.inputProps?.label ?? "")}
          {...aria}
          hint={thisField.inputProps?.hint}
          accept={thisField.inputProps?.accept}
          value={thisField.currentValue ?? null}
          onChange={(file) => {
            form.requestUpdate(id, file);
          }}
        />
      );
    }
    default:
      return null;
  }
};

export default memo(SwitchField);