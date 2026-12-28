import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import type { PostgrestError } from "@supabase/supabase-js";
import FromDate from "@src/helpers/dates";
import { primaryIconButtonStyle } from "@src/components/styles";
import useForm from "@src/hooks/form";
import useField from "@src/hooks/form/useField";
import { defineField } from "@src/hooks/form/types";
import { useFetchAppointmentThemes } from "@src/services/tanstack/data/appointments";
import { useAssignAppointmentTheme } from "@src/services/tanstack/user/appointments";
import { isNoSubscriptionError } from "@src/services/supabase/errors";

// assign_appointment_theme: 22023 si la tematica no tiene puntos
const assignErrorKey = (error: Error) =>
    isNoSubscriptionError(error)
        ? "system:messages.noSubscription"
        : (error as PostgrestError).code === "22023"
        ? "data:appointments.assign.errors.noPoints"
        : "data:appointments.assign.errors.generic";

// Primera tarjeta de la fila de progreso: asigna una tematica al cliente desde una fecha
export const AssignThemeCard = () => {
    const { t } = useTranslation();
    const themesQuery = useFetchAppointmentThemes();
    const assignTheme = useAssignAppointmentTheme();
    // Al montar, para que la fecha sea la de hoy y no la de cuando se cargó la web
    const [config] = useState(() => [
        defineField({ id: "theme", type: "selectOne", currentValue: "", inputProps: {} }),
        defineField({ id: "startDate", type: "date", currentValue: new FromDate().save(), inputProps: {} }),
    ]);
    const { form } = useForm({ config });
    const theme = useField(form, "theme");
    const startDate = useField(form, "startDate");

    const themes = themesQuery.data ?? [];
    const canAssign = !!theme.value && !!startDate.value && !assignTheme.isPending;

    const onAssign = (e: React.FormEvent) => {
        e.preventDefault();
        if (!canAssign) return;
        assignTheme.mutate(
            { theme_id: Number(theme.value), start_date: startDate.value },
            { onSuccess: () => theme.onChange("") },
        );
    };

    return (
        <form onSubmit={onAssign} className={assignStyles.card}>
            <span className={assignStyles.title}>{t("data:appointments.assign.title")}</span>

            {themesQuery.isSuccess && themes.length === 0 ? (
                <p className={assignStyles.hint}>{t("data:appointments.assign.noThemes")}</p>
            ) : (
                <>
                    <select
                        required
                        value={theme.value}
                        aria-label={t("data:appointments.assign.theme")}
                        onChange={(e) => theme.onChange(e.target.value)}
                        className={assignStyles.input}
                    >
                        <option value="" disabled>
                            {t("data:appointments.assign.selectTheme")}
                        </option>
                        {themes.map((option) => (
                            <option key={option.id} value={option.id}>
                                {option.name}
                            </option>
                        ))}
                    </select>

                    <div className="flex flex-row items-center gap-2">
                        <input
                            type="date"
                            required
                            value={startDate.value}
                            aria-label={t("data:appointments.assign.startDate")}
                            title={t("data:appointments.assign.startDate")}
                            onChange={(e) => startDate.onChange(e.target.value)}
                            className={assignStyles.input}
                        />
                        <button
                            type="submit"
                            disabled={!canAssign}
                            title={t("data:appointments.assign.submit")}
                            aria-label={t("data:appointments.assign.submit")}
                            className={primaryIconButtonStyle}
                        >
                            <Plus size={16} />
                        </button>
                    </div>
                </>
            )}

            {themesQuery.isError && (
                <p className={assignStyles.error} role="alert">
                    {t("data:appointments.assign.errors.load")}
                </p>
            )}
            {assignTheme.error && (
                <p className={assignStyles.error} role="alert">
                    {t(assignErrorKey(assignTheme.error))}
                </p>
            )}
        </form>
    );
};

const assignStyles = {
    // Mismo borde y fondo que las tarjetas de progreso, algo mas ancha para los campos
    card: "flex flex-col justify-center gap-2 px-3 py-2.5 bg-white rounded-xl border border-fade-green shadow-2xs focus-within:border-nutrition-green/60 transition-all duration-200 w-52 shrink-0",

    title: "text-[10px] font-bold uppercase tracking-wider text-text-muted select-none",

    // Como el textarea de Goal en la cabecera
    input: "w-full h-8 px-2 text-xs text-text-body bg-gray-blue-50/60 border border-gray-blue-200/80 rounded-lg focus:outline-none focus:ring-1 focus:ring-nutrition-green focus:bg-white",

    hint: "text-xs text-text-muted",

    error: "text-xs text-red-700",
} as const;
