import { useMutation, useQuery } from "@tanstack/react-query";
import { supabase } from "../../supabase/client";
import { queryKeys } from "../keys";
import { dialogSaveKey, queryClient } from "../queryClient";
import { useAppSelector } from "../../../store/store";
import FromDate from "@src/helpers/dates";
import { useGetAuthInfo } from "../auth/get";

// Invalida semanas y busquedas: una nota nueva o borrada puede aparecer en cualquiera
// y el calendario del nutricionista
const invalidateClientNotes = (clientId: string | null) =>
    Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys({ userId: clientId }).user.notes.all }),
        queryClient.invalidateQueries({ queryKey: queryKeys().nutritionist.calendarBase }),
    ]);

// Notas del cliente creadas en la semana (lunes a domingo) de forDate
export const useFetchNutritionistNotes = ({
    forDate,
}: {
    forDate: FromDate;
}) =>
    useFetchNutritionistNotesForDateRange({
        startDate: forDate.thisMonday(),
        endDate: forDate.thisSunday(),
    });

// Notas del cliente creadas entre dos fechas (ambas incluidas)
export const useFetchNutritionistNotesForDateRange = ({
    startDate,
    endDate,
}: {
    startDate: FromDate;
    endDate: FromDate;
}) => {
    const clientId = useAppSelector((state) => state.config.selectedUserId);
    // created_at es timestamptz: de medianoche local del primer dia a la del dia siguiente al ultimo
    const start = new FromDate(startDate.save());
    const afterEnd = new FromDate(endDate.save()).incrementDay(1);

    return useQuery({
        queryKey: queryKeys({ userId: clientId }).user.notes.range(startDate.save(), endDate.save()),
        queryFn: async () => {
            if (!clientId) {
                throw new Error("Client ID is not defined");
            }

            const response = await supabase.from('nutri_client_notes')
                .select('*')
                .eq('client_id', clientId)
                .gte('created_at', start.toISOString())
                .lt('created_at', afterEnd.toISOString())
                .order('created_at');

            if (response.error) {
                throw response.error;
            }

            return response.data;
        },
        enabled: !!clientId,
    });
};

// Todas las notas y tareas del cliente seleccionado, de la mas reciente a la mas antigua
export const useFetchClientNotes = () => {
    const clientId = useAppSelector((state) => state.config.selectedUserId);

    return useQuery({
        queryKey: queryKeys({ userId: clientId }).user.notes.list,
        queryFn: async () => {
            if (!clientId) {
                throw new Error("Client ID is not defined");
            }

            const response = await supabase.from('nutri_client_notes')
                .select('*')
                .eq('client_id', clientId)
                .order('created_at', { ascending: false });

            if (response.error) {
                throw response.error;
            }

            return response.data;
        },
        enabled: !!clientId,
    });
};

export const useSearchNutritionistNote = ({
    search,
}: {
    search: string;
}) => {
    const clientId = useAppSelector((state) => state.config.selectedUserId);
    const trimmed = search.trim();

    return useQuery({
        queryKey: queryKeys({ userId: clientId }).user.notes.search(trimmed),
        queryFn: async () => {
            if (!clientId) {
                throw new Error("Client ID is not defined");
            }

            const response = await supabase.from('nutri_client_notes')
                .select('*')
                .eq('client_id', clientId)
                .ilike('note', `%${trimmed}%`)
                .order('created_at', { ascending: false });

            if (response.error) {
                throw response.error;
            }

            return response.data;
        },
        // Sin texto la busqueda devolveria todas las notas
        enabled: !!clientId && trimmed !== "",
    });
};

// Prioridad de una nota (columna priority): entero de 0 (normal) a 10 (maxima)
export const NOTE_PRIORITY_MIN = 0;
export const NOTE_PRIORITY_MAX = 10;

// Lo que se escribe en el formulario de la nota
export type NoteFields = {
    note: string;
    priority: number;
    // "YYYY-MM-DD" o null: dia en que hay que tenerla en cuenta (sale en el calendario)
    scheduled_date: string | null;
    status: "note" | "task";
};

// Sin id crea la nota del cliente seleccionado; con id la edita (sea del cliente que sea, p. ej.
// desde el calendario). Al editar, appointment_id solo cambia si se pasa
export const useMutateNutritionistNote = () => {
    const clientId = useAppSelector((state) => state.config.selectedUserId);

    return useMutation({
        mutationKey: dialogSaveKey,
        mutationFn: async ({
            id,
            appointment_id,
            status,
            done = false,
            ...fields
        }: NoteFields & {
            id: number | null;
            appointment_id?: number | null;
            // Al editar una tarea completada sigue completada
            done?: boolean;
        }) => {
            if (id === null && !clientId) {
                throw new Error("Client ID is not defined");
            }

            // Columna status: null es una nota; "pending" o "done", una tarea
            const finalStatus = status === "note" ? null : done ? "done" : "pending";

            const response = id === null
                ? await supabase.from('nutri_client_notes')
                    .insert({ ...fields, status: finalStatus, client_id: clientId!, appointment_id: appointment_id ?? null })
                    .select()
                    .single()
                : await supabase.from('nutri_client_notes')
                    .update(appointment_id === undefined
                        ? { ...fields, status: finalStatus }
                        : { ...fields, status: finalStatus, appointment_id })
                    .eq('id', id)
                    .select()
                    .single();

            if (response.error) {
                throw response.error;
            }

            return response.data;
        },
        onSuccess: (note) => invalidateClientNotes(note.client_id),
    });
};

// Marca una tarea como completada o la devuelve a pendiente
export const useCompleteNutritionistNote = () => {
    return useMutation({
        mutationKey: dialogSaveKey,
        mutationFn: async ({ id, done }: { id: number; done: boolean }) => {
            const response = await supabase.from('nutri_client_notes')
                .update({ status: done ? "done" : "pending" })
                .eq('id', id)
                .select('client_id')
                .single();

            if (response.error) {
                throw response.error;
            }

            return response.data;
        },
        onSuccess: (note) => invalidateClientNotes(note.client_id),
    });
};

export const useDeleteNutritionistNote = () => {
    return useMutation({
        mutationKey: dialogSaveKey,
        mutationFn: async (noteId: number) => {
            // Devuelve el cliente de la nota para refrescar sus listas
            const response = await supabase.from('nutri_client_notes')
                .delete()
                .eq('id', noteId)
                .select('client_id')
                .single();

            if (response.error) {
                throw response.error;
            }

            return response.data;
        },
        onSuccess: (note) => invalidateClientNotes(note.client_id),
    });
};

// Notas programadas para date ("YYYY-MM-DD") de todos los clientes del nutricionista, con el
// nombre del cliente y de mayor a menor prioridad
export const useFetchScheduledNutritionistNotes = ({
    date,
}: {
    date: string;
}) => {
    const infoQuery = useGetAuthInfo();
    const nutritionistId = infoQuery.data?.id ?? null;

    return useQuery({
        queryKey: queryKeys({ userId: nutritionistId }).nutritionist.notes.scheduled(date),
        queryFn: async () => {
            if (!nutritionistId) {
                throw new Error("Nutritionist ID is not defined");
            }

            const response = await supabase.from('nutri_client_notes')
                .select('*, client: nutri_clients(name)')
                .eq('nutri_id', nutritionistId)
                .eq('scheduled_date', date)
                .order('priority', { ascending: false })
                .order('created_at');

            if (response.error) {
                throw response.error;
            }

            return response.data;
        },
        enabled: !!nutritionistId,
    });
};

// Tareas sin completar de todos los clientes del nutricionista, sean de la fecha que sean, con el
// nombre del cliente: primero las de mas prioridad
export const useFetchPendingNutritionistTasks = () => {
    const infoQuery = useGetAuthInfo();
    const nutritionistId = infoQuery.data?.id ?? null;

    return useQuery({
        queryKey: queryKeys({ userId: nutritionistId }).nutritionist.notes.pending,
        queryFn: async () => {
            if (!nutritionistId) {
                throw new Error("Nutritionist ID is not defined");
            }

            const response = await supabase.from('nutri_client_notes')
                .select('*, client: nutri_clients(name)')
                .eq('nutri_id', nutritionistId)
                .eq('status', 'pending')
                .order('priority', { ascending: false })
                .order('created_at');

            if (response.error) {
                throw response.error;
            }

            return response.data;
        },
        enabled: !!nutritionistId,
    });
};
