import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import { primaryButtonStyle } from "@src/components/styles";
import useForm from "@src/hooks/form";
import useField from "@src/hooks/form/useField";
import { NumericInput } from "@src/hooks/form/input/inputs/numeric";
import { defineField } from "@src/hooks/form/types";
import { usePendingForm, useRaceDraft } from "../../context/raceDraftContext";
import type { RaceIngredient } from "@src/services/tanstack/data/raceIngredients";
import { IngredientSelect } from "./@components/ingredientSelect";
import { useValidKm } from "../../hooks";
import { roundKm } from "../../validation";

const config = [
  defineField({ id: "km", type: "numeric", currentValue: "", inputProps: { required: true, min: 0, step: "any" } }),
  defineField({ id: "ingredient", type: "selectOne", currentValue: "", inputProps: {} }),
  defineField({ id: "amount", type: "numeric", currentValue: 1, inputProps: { required: true, min: 0, step: "any" } }),
  defineField({ id: "kmSpan", type: "numeric", currentValue: "", inputProps: { min: 0, step: "any" } }),
];

export const AddIntakeForm = ({
  clientId,
  catalog,
}: {
  /** Cliente de la carrera: ordena los ingredientes por score para él */
  clientId: string | null;
  /** Catálogo completo por id, para pintar el ingrediente elegido */
  catalog: Map<number, RaceIngredient>;
}) => {
  const { t } = useTranslation();
  const { updateDraft } = useRaceDraft();
  const { form } = useForm({ config });
  const kmField = useField(form, "km");
  const ingredient = useField(form, "ingredient");
  const amountField = useField(form, "amount");
  const kmSpanField = useField(form, "kmSpan");
  const amount = amountField.value;
  const kmSpan = kmSpanField.value;

  // El ingrediente se conserva tras añadir: no cuenta como dato sin añadir
  usePendingForm(
    "ingredients",
    kmField.value !== "" || kmSpan !== "" || amount !== 1,
  );

  // save_race_plan exige km + km_span <= distancia
  const { km, maxKm } = useValidKm(kmField.value);
  const maxKmSpan = km !== null && maxKm !== undefined ? roundKm(maxKm - km) : undefined;
  const isKmSpanValid =
    kmSpan === "" ||
    (kmSpan > 0 &&
      (km === null || maxKm === undefined || roundKm(km + kmSpan) <= roundKm(maxKm)));
  const canAdd = km !== null && !!ingredient.value && amount !== "" && amount > 0 && isKmSpanValid;

  const onAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAdd) return;
    updateDraft((prev) => ({
      ingredients: [
        ...prev.ingredients,
        {
          ingredient_id: Number(ingredient.value),
          km,
          amount,
          km_span: kmSpan === "" ? null : kmSpan,
        },
      ],
    }));
    // Se conserva el ingrediente para añadir rápido la misma toma en otro km
    kmField.onChange("");
    amountField.onChange(1);
    kmSpanField.onChange("");
  };

  return (
    <form
      onSubmit={onAdd}
      className="grid grid-cols-1 items-end gap-3 md:grid-cols-[7rem_1fr_6rem_7rem_auto]"
    >
      <NumericInput
        value={kmField.value}
        onChange={kmField.onChange}
        inputProps={{ ...kmField.inputProps, label: t("data:races.ingredients.km"), max: maxKm }}
      />
      <IngredientSelect
        clientId={clientId}
        value={ingredient.value}
        onChange={ingredient.onChange}
        catalog={catalog}
      />
      <NumericInput
        value={amount}
        onChange={amountField.onChange}
        inputProps={{ ...amountField.inputProps, label: t("data:races.ingredients.amount") }}
      />
      <NumericInput
        value={kmSpan}
        onChange={kmSpanField.onChange}
        inputProps={{ ...kmSpanField.inputProps, label: t("data:races.ingredients.kmSpan"), max: maxKmSpan }}
      />
      <button type="submit" disabled={!canAdd} className={primaryButtonStyle}>
        <Plus size={16} />
        {t("data:races.ingredients.add")}
      </button>
    </form>
  );
};
