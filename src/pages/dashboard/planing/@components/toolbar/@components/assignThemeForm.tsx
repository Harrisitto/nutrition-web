import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import type { PostgrestError } from "@supabase/supabase-js";
import FromDate from "@src/helpers/dates";
import { primaryButtonStyle } from "@src/components/styles";
import useForm from "@src/hooks/form";
import useField from "@src/hooks/form/useField";
import { defineField } from "@src/hooks/form/types";
import { useFetchAppointmentThemes } from "@src/services/tanstack/data/appointments";
import { useAssignAppointmentTheme } from "@src/services/tanstack/user/appointments";
import { isNoSubscriptionError } from "@src/services/supabase/errors";
import { useNotification } from "@src/store/slices/notification/hook";

// assign_appointment_theme: 22023 si la tematica no tiene puntos
const assignErrorKey = (error: Error) =>
    isNoSubscriptionError(error)
        ? "system:messages.noSubscription"
        : (error as PostgrestError).code === "22023"
        ? "data:appointments.assign.errors.noPoints"
        : "data:appointments.assign.errors.generic";

/** Asigna una temática al cliente desde una fecha. `onAssigned` cierra la ventana */
const AssignThemeForm = ({ onAssigned }: { onAssigned: () => void }) => {
    const { t } = useTranslation();
    const themesQuery = useFetchAppointmentThemes();
    const assignTheme = useAssignAppointmentTheme();
    const { addFormSubmitSucess } = useNotification();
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
            {
                onSuccess: () => {
                    addFormSubmitSucess();
                    onAssigned();
                },
            },
        );
    };

    return (
        <form onSubmit={onAssign} className="flex flex-col gap-3">
            {themesQuery.isSuccess && themes.length === 0 ? (
                <p className={assignStyles.hint}>{t("data:appointments.assign.noThemes")}</p>
            ) : (
                <>
                    <label className={assignStyles.label}>
                        {t("data:appointments.assign.theme")}
                        <select
                            required
                            autoFocus
                            value={theme.value}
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
                    </label>
                    <label className={assignStyles.label}>
                        {t("data:appointments.assign.startDate")}
                        <input
                            type="date"
                            required
                            value={startDate.value}
                            onChange={(e) => startDate.onChange(e.target.value)}
                            className={assignStyles.input}
                        />
                    </label>
                    <button type="submit" disabled={!canAssign} className={`${primaryButtonStyle} self-end`}>
                        <Plus size={16} />
                        {t("data:appointments.assign.submit")}
                    </button>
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
    label: "flex flex-col gap-1 text-xs font-semibold text-dark-green",

    input: "h-9 w-full rounded-lg border bg-white border-nutrition-green/30 px-3 text-sm font-normal text-text-body outline-none focus:border-dark-green",

    hint: "text-sm text-text-muted",

    error: "text-sm text-red-700",
} as const;

export default AssignThemeForm;
