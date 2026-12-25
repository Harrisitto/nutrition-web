import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useFetchDiets } from "@src/services/tanstack/data/diets";
import { useFetchSingleUser } from "@src/services/tanstack/user/profile";
import ChartsAppointmentProgress from "../appointmentProgress";
import { BasalAndFactor, Diet, Email, Goal, LastSeen, Phone, Weight } from "./fields";
import { useBasalTexts, useThisWeekWeight } from "./hooks";
import { HeaderSection } from "./section";

// Los datos del cliente, las preferencias (./foodPreferences.tsx) y las notas (./notes.tsx) salen plegados al entrar, para
// que la tabla quede cerca del calendario.
// Si se abren, siguen abiertos aunque se cambie de cliente, hasta recargar (config.planingHeaderExpanded, sin persistir)

const SummaryItem = ({ label, title, children }: { label: string; title?: string; children: ReactNode }) => (
  <span className="flex min-w-0 items-baseline gap-1.5" title={title}>
    <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-text-muted">{label}</span>
    <span className="truncate text-xs font-semibold text-text-body">{children}</span>
  </span>
);

/** Plegados, solo lo que se mira al planificar: el peso (de él salen los g/kg), el basal, el factor, el objetivo y la dieta */
const ClientSummary = () => {
  const { t } = useTranslation();
  const client = useFetchSingleUser().data;
  const weight = useThisWeekWeight().data;
  const diets = useFetchDiets().data;
  const basal = useBasalTexts();
  if (!client) return null;

  const diet = client.diet_id
    ? diets?.find((d) => d.id === client.diet_id)?.name || t("data:diets.list.untitled")
    : t("data:diets.client.none");

  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-5 gap-y-1">
      <SummaryItem label={t("data:dashboardTable.userInfo.weight")}>{weight ? `${weight} kg` : "—"}</SummaryItem>
      <SummaryItem label={t("data:dashboardTable.userInfo.basal")} title={basal?.basalHint}>
        {basal?.basal ?? "—"}
      </SummaryItem>
      <SummaryItem label={t("data:dashboardTable.userInfo.activityFactor")} title={basal?.factorHint}>
        {basal?.factor ?? "—"}
      </SummaryItem>
      <SummaryItem label={t("data:dashboardTable.userInfo.goal")}>
        <span title={client.goal ?? undefined}>{client.goal?.trim() || "—"}</span>
      </SummaryItem>
      <SummaryItem label={t("data:diets.client.select")}>{diet}</SummaryItem>
    </div>
  );
};

export const ClientDataSection = () => {
  const { t } = useTranslation();

  return (
    <HeaderSection sectionKey="clientData" title={t("data:planing.header.clientData")} summary={<ClientSummary />}>
      <div className="flex flex-row flex-wrap justify-between gap-2">
        <LastSeen />
        <Email />
        <Phone />
        <Weight />
        <BasalAndFactor />
        <Goal />
        <Diet />
      </div>
      <div className="flex flex-row flex-wrap gap-2">
        <ChartsAppointmentProgress />
      </div>
    </HeaderSection>
  );
};
