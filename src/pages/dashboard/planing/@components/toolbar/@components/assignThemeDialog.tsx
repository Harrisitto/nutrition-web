import { useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import type { PostgrestError } from "@supabase/supabase-js";
import FromDate from "@src/helpers/dates";
import { primaryButtonStyle } from "@src/components/styles";
import { useFetchAppointmentThemes } from "@src/services/tanstack/data/appointments";
import { useAssignAppointmentTheme } from "@src/services/tanstack/user/appointments";
import { isNoSubscriptionError } from "@src/services/supabase/errors";
import { useNotification } from "@src/store/slices/notification/hook";
import SelectEditor from "@src/pages/dashboard/planing/@components/table/@components/inputs/default/selectInput";
import ChosenOption from "./chosenOption";

type Theme = NonNullable<ReturnType<typeof useFetchAppointmentThemes>["data"]>[number];

// assign_appointment_theme: 22023 si la tematica no tiene puntos
const assignErrorKey = (error: Error) => {
  if (isNoSubscriptionError(error)) return "system:messages.noSubscription";
  return (error as PostgrestError).code === "22023"
    ? "data:appointments.assign.errors.noPoints"
    : "data:appointments.assign.errors.generic";
};

/**
 * Asigna una temática al cliente desde una fecha. Elegirla en la lista no la asigna todavía: pasa a la fecha, y Enter o el
 * botón lo confirman, porque crea consultas en esos días
 */
const AssignThemeDialog = ({ onClose }: { onClose: () => void }) => {
  const { t } = useTranslation();
  const { data: themes = [], isPending: isLoading, isError } = useFetchAppointmentThemes();
  const { mutate: assignTheme, isPending, error } = useAssignAppointmentTheme();
  const { addFormSubmitSucess } = useNotification();
  const [themeId, setThemeId] = useState<number>();
  // Al montar, para que la fecha sea la de hoy y no la de cuando se cargó la web
  const [startDate, setStartDate] = useState(() => new FromDate().save());
  const dateRef = useRef<HTMLInputElement>(null);

  // La elegida puede no verse en la lista (al buscar otra): se dice junto a la fecha cuál se va a asignar
  const chosenTheme = themes.find((theme) => theme.id === themeId);
  const canAssign = !!chosenTheme && !!startDate && !isPending;
  const emptyText = isError ? "data:appointments.assign.errors.load" : "data:appointments.assign.noThemes";

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canAssign) return;
    assignTheme(
      { theme_id: chosenTheme.id, start_date: startDate },
      {
        onSuccess: () => {
          addFormSubmitSucess();
          onClose();
        },
      },
    );
  };

  return (
    <SelectEditor<Theme>
      title={t("data:appointments.assign.title")}
      options={themes}
      getOptionId={(theme) => theme.id}
      getOptionLabel={(theme) => theme.name}
      renderOption={(theme) => <ChosenOption name={theme.name} isChosen={theme.id === themeId} />}
      onSave={(theme) => {
        setThemeId(theme.id);
        dateRef.current?.focus();
      }}
      onClose={onClose}
      closeOnSave={false}
      showActions={false}
      emptyText={t(isLoading ? "system:messages.loading" : emptyText)}
      listFooter={
        themes.length > 0 && (
          <form
            onSubmit={onSubmit}
            // Las flechas cambian la fecha y Enter asigna: que no lleguen a la lista, que los usa para elegir
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key.startsWith("Arrow")) e.stopPropagation();
            }}
            className="space-y-3 border-t border-nutrition-green/20 pt-3"
          >
            {chosenTheme && (
              <p className="text-sm text-text-body">
                {t("data:appointments.assign.theme")}: <strong className="text-dark-green">{chosenTheme.name}</strong>
              </p>
            )}
            <div className="flex flex-wrap items-end justify-between gap-3">
              <label className="flex flex-col gap-1 text-xs font-semibold text-dark-green">
                {t("data:appointments.assign.startDate")}
                <input
                  ref={dateRef}
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-9 rounded-lg border border-nutrition-green/30 bg-white px-3 text-sm font-normal text-text-body outline-none focus:border-dark-green"
                />
              </label>
              <button type="submit" disabled={!canAssign} className={primaryButtonStyle}>
                <Plus size={16} />
                {t("data:appointments.assign.submit")}
              </button>
            </div>
            {error && (
              <p className="text-sm text-red-700" role="alert">
                {t(assignErrorKey(error))}
              </p>
            )}
          </form>
        )
      }
    />
  );
};

export default AssignThemeDialog;
