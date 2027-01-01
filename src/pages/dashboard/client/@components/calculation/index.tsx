import { useTranslation } from "react-i18next";
import { AnimationLoading } from "@src/components/global/Animations";
import { useUnsavedChanges } from "@src/hooks/navigation/unsavedChanges";
import { ClientData } from "./clientData";
import { Energy } from "./energy";
import { Formulas } from "./formulas";
import { useCalculation, useFetchCalculationData, type CalculationData } from "./hook";
import { Macros } from "./macros";
import { SavePlan } from "./savePlan";

/** Cálculo de las kcal sin entreno del cliente, que se guarda como pauta */
export const Calculation = () => {
  const { t } = useTranslation();
  const { data, isError } = useFetchCalculationData();

  // El formulario parte de la última pauta guardada: no se pinta hasta que ha llegado todo
  if (data) return <CalculationForm data={data} />;
  if (isError)
    return (
      <p className="p-4 text-sm text-red-700" role="alert">
        {t("data:clientPage.loadError")}
      </p>
    );
  return (
    <div className="flex w-full justify-center py-16">
      <AnimationLoading size={80} />
    </div>
  );
};

const CalculationForm = ({ data }: { data: CalculationData }) => {
  const { t } = useTranslation();
  const calculation = useCalculation(data);
  useUnsavedChanges(calculation.isDirty, t("data:clientPage.plan.unsaved"));

  return (
    <div className="flex flex-col gap-5">
      <ClientData data={data} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Formulas calculation={calculation} data={data} />
        <Energy calculation={calculation} data={data} />
        <Macros calculation={calculation} />
        <SavePlan calculation={calculation} plans={data.plans} />
      </div>
    </div>
  );
};
