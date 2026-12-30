import { fieldIds, useContextFormPreset, useIsGlobalPreset, usePresetDraft } from "./hook";
import { useInsertPreset, useMutatePreset } from "@src/services/tanstack/user/preset";
import { useNotification } from "@src/store/slices/notification/hook";
import type { InputState } from "@src/hooks/form/types";

// Guarda el formulario: cambia el preset abierto para editar o crea uno nuevo
export const useSubmit = () => {
    const { form } = useContextFormPreset();
    const { draft, discard } = usePresetDraft();
    const isGlobal = useIsGlobalPreset();
    const insertPreset = useInsertPreset();
    const mutatePreset = useMutatePreset();
    const { addFormSubmitSucess } = useNotification();

    const onSubmit = () => {
        if (!form.validateForm()) return;
        const data = form.getState();
        const name = data[fieldIds.name];
        const comment = data[fieldIds.comment];

        const multiValue = Object.entries(data).reduce((acc, [key, value]) => {
            if (fieldIds.meal.isId(key)) {
                const mealType = value as InputState<'recipeType'>['currentValue'];
                const mealId = fieldIds.meal.parseId(key);
                if (mealType && mealId) {
                    acc.meals.push({
                        meal_id: mealId,
                        type_id: mealType,
                    });
                }
            } else if (fieldIds.trainingHc.isId(key)) {
                const trainingHcValue = value as InputState<'numeric'>['currentValue'];
                const trainingHcIndex = fieldIds.trainingHc.parseId(key);
                const numericTrainingHc = Number(trainingHcValue);
                if (
                    trainingHcIndex !== null &&
                    trainingHcValue !== "" &&
                    !Number.isNaN(numericTrainingHc)
                ) {
                    acc.trainingHc[trainingHcIndex] = numericTrainingHc;
                }
            }
            return acc;
        }, { meals: [], trainingHc: [] } as { meals: { meal_id: number; type_id: number }[]; trainingHc: number[] });

        const lastTrainingHcIndex = multiValue.trainingHc.reduce(
            (lastIndex, hc, index) => (Number.isNaN(hc) ? lastIndex : index),
            -1,
        );

        const trainingHc =
            lastTrainingHcIndex === -1
                ? []
                : Array.from({ length: lastTrainingHcIndex + 1 }, (_, index) => {
                    const hc = multiValue.trainingHc[index];
                    return typeof hc === "number" && !Number.isNaN(hc) ? hc : 0;
                });

        const values = { name, comment, meals: multiValue.meals, training_hc: trainingHc };
        // Si falla, la mutación avisa y el formulario se queda como está para repetirlo
        const onSuccess = () => {
            discard();
            addFormSubmitSucess();
        };
        if (draft?.mode === "edit") mutatePreset.mutate({ presetId: draft.preset.id, ...values }, { onSuccess });
        else insertPreset.mutate({ ...values, global: isGlobal || !!data[fieldIds.forAllClients] }, { onSuccess });
    };

    return { onSubmit, isPending: insertPreset.isPending || mutatePreset.isPending };
};
