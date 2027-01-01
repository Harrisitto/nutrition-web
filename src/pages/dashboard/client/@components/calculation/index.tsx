import { useTranslation } from "react-i18next";
import { AnimationLoading } from "@src/components/global/Animations";
import FromDate from "@src/helpers/dates";
import { useUnsavedChanges } from "@src/hooks/navigation/unsavedChanges";
import { useMeasureIds, type MeasureIds } from "@src/services/tanstack/data/catalogIds";
import { useFetchEnergyPlans, type EnergyPlan } from "@src/services/tanstack/user/energyPlans";
import {
  useFetchBmrBreakdown,
  useFetchUserWeightForDateRange,
} from "@src/services/tanstack/user/info";
import { useFetchLatestMeasures } from "@src/services/tanstack/user/measures";
import { useFetchSingleUser } from "@src/services/tanstack/user/profile";
import { ClientData } from "./clientData";
import { Energy } from "./energy";
import { Formulas } from "./formulas";
import { toBodyData, useCalculation, type ClientBasics, type LatestMeasures } from "./hook";
import { Macros } from "./macros";
import { SavePlan } from "./savePlan";

const thisWeek = () => {
  const today = new FromDate();
  return { startDate: today.thisMonday(), endDate: today.thisSunday() };
};

/** Cálculo de las kcal sin entreno del cliente, que se guarda como pauta */
export const Calculation = () => {
  const { t } = useTranslation();
  const clientQuery = useFetchSingleUser();
  const measureIdsQuery = useMeasureIds();
  const measuresQuery = useFetchLatestMeasures();
  const plansQuery = useFetchEnergyPlans();
  // El peso y el factor de esta semana, los mismos que usa la planificación
  const week = thisWeek();
  const basalQuery = useFetchBmrBreakdown(week);
  const weightQuery = useFetchUserWeightForDateRange(week);

  if (
    clientQuery.isError ||
    measureIdsQuery.isError ||
    measuresQuery.isError ||
    basalQuery.isError ||
    weightQuery.isError
  )
    return (
      <p className="p-4 text-sm text-red-700" role="alert">
        {t("data:clientPage.loadError")}
      </p>
    );
  if (
    !clientQuery.data ||
    !measureIdsQuery.data ||
    !measuresQuery.data ||
    !plansQuery.data ||
    !basalQuery.data ||
    weightQuery.data === undefined
  )
    return (
      <div className="flex w-full justify-center py-16">
        <AnimationLoading size={80} />
      </div>
    );

  return (
    <CalculationForm
      client={clientQuery.data}
      measureIds={measureIdsQuery.data}
      measures={measuresQuery.data}
      weekWeightKg={weightQuery.data}
      plans={plansQuery.data}
      activityFactor={basalQuery.data}
    />
  );
};

const CalculationForm = ({
  client,
  measureIds,
  measures,
  weekWeightKg,
  plans,
  activityFactor: { factor, isDefaultFactor },
}: {
  client: ClientBasics;
  measureIds: MeasureIds;
  measures: LatestMeasures;
  weekWeightKg: number;
  plans: EnergyPlan[];
  activityFactor: { factor: number; isDefaultFactor: boolean };
}) => {
  const { t } = useTranslation();
  const calculation = useCalculation({
    body: toBodyData(client, measures, measureIds, weekWeightKg),
    factor,
    plans,
  });
  useUnsavedChanges(calculation.isDirty, t("data:clientPage.plan.unsaved"));

  return (
    <div className="flex flex-col gap-5">
      <ClientData
        client={client}
        measureIds={measureIds}
        measures={measures}
        body={calculation.body}
      />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Formulas calculation={calculation} />
        <Energy
          calculation={calculation}
          defaultFactor={isDefaultFactor && plans.length === 0 ? factor : null}
        />
        <Macros calculation={calculation} />
        <SavePlan calculation={calculation} plans={plans} />
      </div>
    </div>
  );
};
