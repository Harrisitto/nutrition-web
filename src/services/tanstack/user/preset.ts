import { supabase } from "@src/services/supabase/client";
import { queryKeys } from "../keys";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { dialogSaveKey, queryClient } from "../queryClient";
import { useAppSelector } from "@src/store/store";
import { useNotification } from "@src/store/slices/notification/hook";
import { isUniqueViolation } from "@src/services/supabase/errors";
import { useGetAuthSession } from "../auth/get";
import type FromDate from "@src/helpers/dates";
import { useInvalidateMeals } from "./meals";

/*
 * Días predefinidos del nutricionista (vistas nutri_predefined_days + nutri_predefined_meals): un nombre,
 * un comentario, los HC de entreno y el tipo de cada comida. client_id null = global (sirve para todos sus
 * clientes). nutri_id lo pone la base de datos y no cambia. El nombre es único por cliente (23505).
 */

export type Preset = NonNullable<ReturnType<typeof useFetchPresets>["data"]>[number];

const selectFromMeal = (languageCode: ReturnType<typeof useLanguageCode>) => {
    return `*,
        meals: nutri_predefined_meals(
        day_id,
        meal: catalog_meals(
            id,
            position,
            name: name->>${languageCode}
        ),
        type: recipe_type(
            *,
            name: name->>${languageCode}
        ))` as const;
}

type PresetMeal = { meal_id: number; type_id: number };

export type PresetValues = {
    name: string;
    comment: string;
    training_hc: number[];
    meals: PresetMeal[];
};

// Tras cualquier cambio, también si falla, se vuelven a leer las listas: un preset global sale en la de cada
// cliente. Con la promesa devuelta, la mutación termina cuando la lista ya está al día
const refreshPresets = () => queryClient.invalidateQueries({ queryKey: queryKeys().user.presetsBase });

const usePresetError = () => {
    const { add, addMutationError } = useNotification();
    return (error: unknown) => {
        if (isUniqueViolation(error)) add({ type: "error", message: "forms:preset.errors.duplicatedName" });
        else addMutationError(error);
    };
};

// global: solo los presets con client_id null. Si no, los globales más los del cliente
export const useFetchPresets = ({ global = false }: { global?: boolean } = {}) => {
    const userId = useAppSelector((state) => state.config.selectedUserId);
    const { data: session } = useGetAuthSession();
    const nutriId = session?.userId;
    const languageCode = useLanguageCode();

    return useQuery({
        queryKey: global
            ? queryKeys({ userId: nutriId }).user.globalPresets
            : queryKeys({
                userId,
            }).user.presets,
        queryFn: async () => {
            const query = supabase
                .from("nutri_predefined_days")
                .select(selectFromMeal(languageCode))
                // Por orden de creación: sin él, un preset editado cambiaría de sitio en la lista
                .order("id")
                // Por la posición de la comida en el día. Tiene que estar también en el select
                .order("meal(position)", { referencedTable: "meals" });

            if (global) {
                if (!nutriId) throw new Error("Nutritionist ID is required to fetch global presets");
                const { data, error } = await query
                    .is("client_id", null)
                    .eq("nutri_id", nutriId);
                if (error) throw error;
                return data;
            }

            if (!userId) throw new Error("User ID is required to fetch presets");
            const { data, error } = await query.or(
                `client_id.is.null,client_id.eq.${userId}`,
            );

            if (error) throw error;
            return data;
        }
    })
}

/** Crea un preset: global o, si no, del cliente seleccionado */
export const useInsertPreset = () => {
    const userId = useAppSelector((state) => state.config.selectedUserId);
    const onError = usePresetError();

    return useMutation({
        mutationFn: async ({ global, meals, ...day }: PresetValues & { global: boolean }) => {
            if (!global && !userId) throw new Error("User ID is required to insert preset");
            // El día y sus comidas en la misma sentencia
            const { error } = await supabase
                .from("nutri_predefined_days")
                .insert({ ...day, meal_types: meals, client_id: global ? null : userId });
            if (error) throw error;
        },
        onSettled: refreshPresets,
        onError,
    });
};

/** Cambia un preset guardado. Los días en los que ya se puso no cambian */
export const useMutatePreset = () => {
    const onError = usePresetError();

    return useMutation({
        mutationFn: async ({ presetId, meals, ...day }: PresetValues & { presetId: number }) => {
            // single: si el preset ya no existe, es un error y no un guardado sin efecto
            const { error } = await supabase
                .from("nutri_predefined_days")
                // meal_types deja el día solo con esas comidas, en la misma sentencia
                .update({ ...day, meal_types: meals })
                .eq("id", presetId)
                .select("id")
                .single();
            if (error) throw error;
        },
        onSettled: refreshPresets,
        onError,
    });
};

/**
 * Pone un preajuste en un día del cliente seleccionado: entreno, comentario y la pauta de sus comidas
 * (RPC user_planning_days_apply_preset). Todo o nada. Termina cuando la semana ya está releída
 */
export const useApplyPresetToDay = () => {
    const userId = useAppSelector((state) => state.config.selectedUserId);
    const language = useLanguageCode();
    const invalidateMeals = useInvalidateMeals();
    const { addMutationError } = useNotification();

    return useMutation({
        mutationKey: dialogSaveKey,
        mutationFn: async ({ date, presetId }: { date: FromDate; presetId: number }) => {
            if (!userId) throw new Error("User ID is required to apply a preset");
            const { error } = await supabase.rpc("user_planning_days_apply_preset", {
                p_client_id: userId,
                p_date: date.save(),
                p_preset_id: presetId,
            });
            if (error) throw error;
        },
        onError: addMutationError,
        onSettled: (_data, _error, { date }) => {
            const { start, end } = date.weekRange();
            return Promise.all([
                invalidateMeals(),
                // Entreno y comentario del día
                queryClient.invalidateQueries({ queryKey: queryKeys({ userId, language }).user.planing(start, end) }),
            ]);
        },
    });
};

export const useDeletePreset = ({ global = false }: { global?: boolean } = {}) => {
    const userId = useAppSelector((state) => state.config.selectedUserId);
    const onError = usePresetError();

    return useMutation({
        mutationFn: async (presetId: number) => {
            const query = supabase
                .from("nutri_predefined_days")
                .delete()
                .eq("id", presetId);

            if (global) {
                const { error } = await query.is("client_id", null);
                if (error) throw error;
                return;
            }

            if (!userId) throw new Error("User ID is required to delete preset");
            const { error } = await query.eq("client_id", userId);
            if (error) throw error;
        },
        onSettled: refreshPresets,
        onError,
    });
};
