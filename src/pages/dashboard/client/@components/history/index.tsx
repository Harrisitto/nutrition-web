import { useFetchEnergyPlans } from "@src/services/tanstack/user/energyPlans";
import { PeriodBar } from "../periodBar";
import type { PeriodState } from "../periodState";
import { PlannedDays } from "./plannedDays";
import { PlannedWeeks } from "./plannedWeeks";
import { Plans } from "./plans";

/** Lo que se ha pautado al cliente: la media de cada semana, cada día y los cambios de pauta */
export const History = ({ periodState }: { periodState: PeriodState }) => {
  const plans = useFetchEnergyPlans().data ?? [];
  return (
    <div className="flex flex-col gap-5">
      <PeriodBar state={periodState} />
      <PlannedWeeks period={periodState.period} plans={plans} />
      <PlannedDays period={periodState.period} plans={plans} />
      <Plans plans={plans} />
    </div>
  );
};
