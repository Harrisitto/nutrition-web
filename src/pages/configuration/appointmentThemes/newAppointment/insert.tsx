import { useInsertAppointmentTheme } from "../../../../services/tanstack/data/appointments";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import { primaryIconButtonStyle } from "@src/components/styles";
import { fieldIds, type useNewAppointmentForm } from "./form";
import { useNotification } from "@src/store/slices/notification/hook";

export const BtnInsertAppointment = ({
    form,
}: {
    form: ReturnType<typeof useNewAppointmentForm>["form"];
}) => {
    const { t } = useTranslation();
    const { addMutationError } = useNotification();
    const insertAppointmentTheme = useInsertAppointmentTheme();

    const handleSubmit = (e: React.MouseEvent<HTMLButtonElement>) => {
        e.preventDefault();
        // Values live in the Form instance, read them at click time
        if (!form.validateForm()) return;
        const state = form.getState();
        insertAppointmentTheme.mutate(
            { name: state[fieldIds.name] },
            {
                onSuccess: () => form.reset(),
                onError: addMutationError,
            },
        );
    };

    return (
        <button
            type="submit"
            onClick={handleSubmit}
            disabled={insertAppointmentTheme.isPending}
            title={t("data:configuration.sections.appointmentThemes.forms.appointment.submit")}
            aria-label={t("data:configuration.sections.appointmentThemes.forms.appointment.submit")}
            className={primaryIconButtonStyle}
        >
            <Plus size={18} />
        </button>
    );
};
