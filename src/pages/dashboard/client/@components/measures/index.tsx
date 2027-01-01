import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Plus } from "lucide-react";
import { AnimationLoading } from "@src/components/global/Animations";
import { primaryButtonStyle } from "@src/components/styles";
import FromDate from "@src/helpers/dates";
import { planUntil, plansBetween, useFetchEnergyPlans } from "@src/services/tanstack/user/energyPlans";
import { useMeasureIds } from "@src/services/tanstack/data/catalogIds";
import {
  useFetchAllMeasures,
  useFetchUserMeasuresForDateRange,
  type MeasuresById,
} from "@src/services/tanstack/user/measures";
import { PeriodBar } from "../periodBar";
import type { PeriodState } from "../periodState";
import { usePlanMarkers } from "../planMarkers";
import { sortMeasures } from "./catalog";
import { OtherMeasures } from "./otherMeasures";
import { Records } from "./records";
import { RegisterMeasures } from "./registerMeasures";
import { Weight } from "./weight";

/** Lo medido al cliente: el peso con sus pautas, las demás medidas y los registros para corregirlos */
export const Measures = ({ periodState }: { periodState: PeriodState }) => {
  const { t } = useTranslation();
  // Día que se está apuntando o corrigiendo; null con la ventana cerrada
  const [editedDate, setEditedDate] = useState<string | null>(null);
  const today = new FromDate().save();
  // Semanas enteras, para que la media de la primera no salga de media semana
  const start = periodState.period.start.thisMonday().save();
  const end = periodState.period.end.save();

  const plans = useFetchEnergyPlans().data ?? [];
  const shownPlans = plansBetween(plans, start, end < today ? end : today);
  // El resumen de cada pauta cuenta todas sus semanas, aunque en la gráfica se vea solo una parte
  const fetchStart = [start, ...shownPlans.map(({ from }) => from)].sort()[0];
  const fetchEnd = [end, ...shownPlans.map((plan) => planUntil(plans, plan))].sort().at(-1) ?? end;

  const measureIdsQuery = useMeasureIds();
  const catalogQuery = useFetchAllMeasures();
  const measuresQuery = useFetchUserMeasuresForDateRange({
    startDate: new FromDate(fetchStart),
    endDate: new FromDate(fetchEnd),
    keepPrevious: true,
  });
  const markers = usePlanMarkers(plans, start, end);

  if (measureIdsQuery.isError || catalogQuery.isError || measuresQuery.isError)
    return (
      <p className="p-4 text-sm text-red-700" role="alert">
        {t("data:clientPage.loadError")}
      </p>
    );
  if (!measureIdsQuery.data || !catalogQuery.data || !measuresQuery.data)
    return (
      <div className="flex w-full justify-center py-16">
        <AnimationLoading size={80} />
      </div>
    );

  const measureIds = measureIdsQuery.data;
  const catalog = sortMeasures(catalogQuery.data);
  const records = measuresQuery.data;
  const shownRecords: MeasuresById = Object.fromEntries(
    Object.entries(records).map(([id, points = []]) => [
      id,
      points.filter(({ date }) => date >= start && date <= end),
    ]),
  );

  return (
    <div className="flex flex-col gap-5">
      <PeriodBar state={periodState}>
        <button type="button" onClick={() => setEditedDate(today)} className={primaryButtonStyle}>
          <Plus className="h-4 w-4" />
          {t("data:clientPage.measures.register")}
        </button>
      </PeriodBar>
      <div
        className={`flex flex-col gap-5 transition-opacity ${measuresQuery.isPlaceholderData ? "opacity-60" : ""}`}
      >
        <Weight
          weighIns={records[measureIds.weight] ?? []}
          plans={plans}
          shownPlans={shownPlans}
          start={start}
          end={end}
          markers={markers}
        />
        <OtherMeasures
          catalog={catalog.filter(({ id }) => id !== measureIds.weight)}
          records={shownRecords}
          start={start}
          end={end}
          markers={markers}
        />
        <Records catalog={catalog} records={shownRecords} onEdit={setEditedDate} />
      </div>
      {editedDate && (
        <RegisterMeasures
          catalog={catalog}
          measureIds={measureIds}
          initialDate={editedDate}
          onClose={() => setEditedDate(null)}
        />
      )}
    </div>
  );
};
