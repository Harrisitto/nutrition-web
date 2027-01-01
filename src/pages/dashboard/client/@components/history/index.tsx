import { useTranslation } from "react-i18next";
import { useFetchEnergyPlans } from "@src/services/tanstack/user/energyPlans";
import { PeriodBar } from "../periodBar";
import type { PeriodState } from "../periodState";
import { PlannedDays } from "./plannedDays";
import { PlannedWeeks } from "./plannedWeeks";
import { Plans } from "./plans";

/** Lo que se ha pautado al cliente: la media de cada semana, cada día y los cambios de pauta */
export const History = ({ periodState }: { periodState: PeriodState }) => {
  const { t } = useTranslation();
  const { data, isError } = useFetchEnergyPlans();
  const plans = data ?? [];
  return (
    <div className="flex flex-col gap-5">
      <PeriodBar state={periodState} />
      <PlannedWeeks period={periodState.period} plans={plans} />
      <PlannedDays period={periodState.period} plans={plans} />
      {data && <Plans plans={data} />}
      {!data && isError && (
        <p className="text-sm text-red-700" role="alert">
          {t("data:clientPage.loadError")}
        </p>
      )}
    </div>
  );
};
