import { useTranslation } from "react-i18next";
import {
  DraftContext,
  fieldIds,
  type PlannedDay,
  type PresetDraft,
  PresetFormProvider,
  ScopeContext,
  useContextFormPreset,
  useIsGlobalPreset,
  usePresetDraft,
} from "./hook";
import { useSubmit } from "./submit";
import {
  useFetchBmr,
  useFetchUserWeightForDateRange,
} from "@src/services/tanstack/user/info";
import FromDate from "@src/helpers/dates";
import { useEffect, useMemo, useState } from "react";
import { useAppSelector } from "@src/store/store";
import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES } from "@src/hooks/navigation/routes";

const DraftProvider = ({
  draft,
  setDraft,
  children,
}: {
  draft: PresetDraft | null;
  setDraft: (draft: PresetDraft | null) => void;
  children: React.ReactNode;
}) => {
  const { t } = useTranslation();
  const { form, isDirty } = useContextFormPreset();

  const value = useMemo(
    () => ({
      draft,
      open: (next: PresetDraft | null) => {
        if (isDirty() && !window.confirm(t("forms:preset.confirmDiscard"))) return;
        form.reset();
        setDraft(next);
      },
      discard: () => {
        form.reset();
        setDraft(null);
      },
    }),
    [draft, setDraft, form, isDirty, t],
  );

  return <DraftContext.Provider value={value}>{children}</DraftContext.Provider>;
};

export const Provider = ({
  children,
  global = false,
}: {
  children: React.ReactNode;
  global?: boolean;
}) => {
  const scope = useMemo(() => ({ global }), [global]);
  const clientId = useAppSelector((state) => state.config.selectedUserId);
  // «Guardar como preajuste», en la cabecera de un día de la planificación, trae aquí ese día
  const { location, navigateTo } = useAppNavigation();
  const plannedDay = (location.state as { plannedDay?: PlannedDay } | null)?.plannedDay;
  const [draft, setDraft] = useState<PresetDraft | null>(plannedDay ? { mode: "day", day: plannedDay } : null);

  // Se abre una vez: al recargar o volver atrás después de guardarlo no sale otra vez
  useEffect(() => {
    if (plannedDay) navigateTo(APP_ROUTES.FORM_PRESET, { replace: true });
  }, [plannedDay, navigateTo]);

  // Lo abierto es del cliente que había: con otro seleccionado, se guardaría en el que no es
  const [draftClientId, setDraftClientId] = useState(clientId);
  if (draftClientId !== clientId) {
    setDraftClientId(clientId);
    if (!global) setDraft(null);
  }

  return (
    <ScopeContext.Provider value={scope}>
      <PresetFormProvider global={global} draft={draft}>
        <DraftProvider draft={draft} setDraft={setDraft}>
          {children}
        </DraftProvider>
      </PresetFormProvider>
    </ScopeContext.Provider>
  );
};

export const FieldMeal = () => {
  const formPreset = useContextFormPreset();
  return formPreset.Fields.filter((field) =>
    fieldIds.meal.isId(field.key ?? ""),
  );
};

export const FieldTrainingHc = () => {
  const formPreset = useContextFormPreset();
  return formPreset.Fields.filter((field) =>
    fieldIds.trainingHc.isId(field.key ?? ""),
  );
};

export const FieldText = () => {
  const formPreset = useContextFormPreset();
  return formPreset.Fields.filter((field) => {
    const key = field.key ?? "";
    return key === fieldIds.name || key === fieldIds.comment || key === fieldIds.forAllClients;
  });
};

export const Resume = () => {
  const formPreset = useContextFormPreset();
  // Un preset global no pertenece a ningún cliente: no hay BMR ni peso con los que comparar
  const isGlobal = useIsGlobalPreset();
  const weekDate = new FromDate();

  const userBmr = useFetchBmr({
    startDate: weekDate.thisMonday(),
    endDate: weekDate.thisSunday(),
  });

  const userWeight = useFetchUserWeightForDateRange({
    startDate: weekDate.thisMonday(),
    endDate: weekDate.thisSunday(),
  });

  const { t } = useTranslation();
  const data = formPreset.derivedState;
  if (!data) return null;

  const weight = userWeight.data ?? 0;
  const bmr = userBmr.data ?? 0;
  const balanceKcal = data.totalKcal - bmr;
  const carbsPerKg = weight > 0 ? data.totalCarbs / weight : 0;
  const fatsPerKg = weight > 0 ? data.totalFat / weight : 0;
  const proteinPerKg = weight > 0 ? data.totalProtein / weight : 0;

  return (
    <div className="mt-3">
      <div className="grid grid-cols-1 gap-3">
        <div className="flex items-center justify-between rounded-md bg-white px-3 py-2">
          <h3 className="text-sm font-medium text-text-muted">
            {t("forms:preset.fields.mealsKcal")}
          </h3>
          <p className="text-base font-semibold text-text-title">
            {data.mealKcal}
          </p>
        </div>

        <div className="flex items-center justify-between rounded-md bg-white px-3 py-2">
          <h3 className="text-sm font-medium text-text-muted">
            {t("forms:preset.fields.trainingKcal")}
          </h3>
          <p className="text-base font-semibold text-text-title">
            {data.trainingKcal}
          </p>
        </div>

        <div className="flex items-center justify-between rounded-md border border-nutrition-green/20 bg-nutrition-green/10 px-3 py-2">
          <h3 className="text-sm font-semibold text-text-subtitle">
            {t("forms:preset.fields.totalKcal")}
          </h3>
          <p className="text-lg font-bold text-dark-green">{data.totalKcal}</p>
        </div>

        {!isGlobal && (
          <>
            <div className="flex items-center justify-between rounded-md bg-white px-3 py-2">
              <h3 className="text-sm font-medium text-text-muted">
                {t("forms:preset.fields.balanceKcal")}
              </h3>
              <p className="text-base font-semibold text-text-title">
                {balanceKcal.toFixed(0)}
              </p>
            </div>

            <div className="flex items-center justify-between rounded-md bg-white px-3 py-2">
              <h3 className="text-sm font-medium text-text-muted">
                {t("forms:preset.fields.carbsPerKg")}
              </h3>
              <p className="text-base font-semibold text-text-title">
                {carbsPerKg.toFixed(2)}
              </p>
            </div>

            <div className="flex items-center justify-between rounded-md bg-white px-3 py-2">
              <h3 className="text-sm font-medium text-text-muted">
                {t("forms:preset.fields.fatsPerKg")}
              </h3>
              <p className="text-base font-semibold text-text-title">
                {fatsPerKg.toFixed(2)}
              </p>
            </div>

            <div className="flex items-center justify-between rounded-md bg-white px-3 py-2">
              <h3 className="text-sm font-medium text-text-muted">
                {t("forms:preset.fields.proteinPerKg")}
              </h3>
              <p className="text-base font-semibold text-text-title">
                {proteinPerKg.toFixed(2)}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export const SubmitPreset = () => {
  const { onSubmit, isPending } = useSubmit();
  const { draft, open } = usePresetDraft();
  const { t } = useTranslation();
  return (
    <div className="mt-4 flex gap-2">
      {draft && (
        <button
          type="button"
          onClick={() => open(null)}
          disabled={isPending}
          className="shrink-0 cursor-pointer rounded-md border border-nutrition-green/30 px-4 py-2 text-sm font-semibold text-dark-green transition-colors hover:bg-nutrition-green/10 disabled:opacity-50"
        >
          {t("system:messages.cancel")}
        </button>
      )}
      <button
        type="button"
        onClick={onSubmit}
        disabled={isPending}
        className="inline-flex w-full items-center justify-center rounded-md bg-nutrition-green px-4 py-2 text-sm font-semibold text-white-green transition-colors hover:bg-dark-green focus:outline-none focus:ring-2 focus:ring-nutrition-green/50 focus:ring-offset-2 cursor-pointer disabled:opacity-50"
      >
        {t(draft?.mode === "edit" ? "forms:preset.fields.saveChanges" : "forms:preset.fields.submit")}
      </button>
    </div>
  );
};
