import { useTranslation } from "react-i18next";
import { AnimationLoading } from "@src/components/global/Animations";
import FromDate from "@src/helpers/dates";
import { useFetchEnergyPlans, type EnergyPlan } from "@src/services/tanstack/user/energyPlans";
import {
  useFetchBmr,
  useFetchBmrBreakdown,
  useFetchUserWeightForDateRange,
} from "@src/services/tanstack/user/info";
import { useFetchLatestMeasures } from "@src/services/tanstack/user/measures";
import { useFetchSingleUser } from "@src/services/tanstack/user/profile";
import { useFormat } from "../format";
import { ClientData } from "./clientData";
import { Energy } from "./energy";
import { Formulas } from "./formulas";
import { History } from "./history";
import { toBodyData, useCalculation, type ClientBasics, type LatestMeasures } from "./hook";
import { Macros } from "./macros";
import { SavePlan } from "./savePlan";

const thisWeek = () => {
  const today = new FromDate();
  return { startDate: today.thisMonday(), endDate: today.thisSunday() };
};

/** Cálculo de las kcal sin entreno del cliente, con su pauta y el historial de cambios */
export const Calculation = () => {
  const { t } = useTranslation();
  const clientQuery = useFetchSingleUser();
  const measuresQuery = useFetchLatestMeasures();
  const plansQuery = useFetchEnergyPlans();
  // El peso y el factor de esta semana, los mismos que usa la planificación
  const week = thisWeek();
  const basalQuery = useFetchBmrBreakdown(week);
  const weightQuery = useFetchUserWeightForDateRange(week);

  if (clientQuery.isError || measuresQuery.isError || basalQuery.isError || weightQuery.isError)
    return (
      <p className="p-4 text-sm text-red-700" role="alert">
        {t("data:clientPage.loadError")}
      </p>
    );
  if (
    !clientQuery.data ||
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
      measures={measuresQuery.data}
      weekWeightKg={weightQuery.data}
      plans={plansQuery.data}
      activityFactor={basalQuery.data}
    />
  );
};

const CalculationForm = ({
  client,
  measures,
  weekWeightKg,
  plans,
  activityFactor: { factor, isDefaultFactor },
}: {
  client: ClientBasics;
  measures: LatestMeasures;
  weekWeightKg: number;
  plans: EnergyPlan[];
  activityFactor: { factor: number; isDefaultFactor: boolean };
}) => {
  const calculation = useCalculation({
    body: toBodyData(client, measures, weekWeightKg),
    factor,
    plans,
  });

  return (
    <div className="flex flex-col gap-5">
      <ProvisionalNotice />
      <ClientData client={client} measures={measures} body={calculation.body} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Formulas calculation={calculation} />
        <Energy
          calculation={calculation}
          defaultFactor={isDefaultFactor && plans.length === 0 ? factor : null}
        />
        <Macros calculation={calculation} />
        <SavePlan calculation={calculation} plans={plans} />
      </div>
      <History plans={plans} />
    </div>
  );
};

/** PROVISIONAL, mientras la pauta no se guarde en la base de datos ni la use la planificación */
const ProvisionalNotice = () => {
  const { t } = useTranslation();
  const format = useFormat();
  const current = useFetchBmr(thisWeek()).data;

  return (
    <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-900">
      {t("data:clientPage.provisional")}
      {current != null &&
        ` ${t("data:clientPage.provisionalCurrent", { kcal: format.number(current) })}`}
    </p>
  );
};
