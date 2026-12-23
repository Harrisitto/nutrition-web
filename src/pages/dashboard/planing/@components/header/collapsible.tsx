import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useFetchDiets } from "@src/services/tanstack/data/diets";
import { useFetchSingleUser } from "@src/services/tanstack/user/profile";
import { useAppDispatch, useAppSelector } from "@src/store/store";
import { setPlaningHeaderExpanded } from "@src/store/slices/config/store";
import { AddNoteForm } from "../../../@components/notes/addNoteForm";
import ChartsAppointmentProgress from "../appointmentProgress";
import { BasalAndFactor, Diet, Email, Goal, LastSeen, Phone, Weight } from "./fields";
import { useBasalTexts, useThisWeekWeight } from "./hooks";

// Los dos bloques de la cabecera salen plegados al entrar, para que la tabla quede cerca del calendario. Si se abren,
// siguen abiertos aunque se cambie de cliente, hasta recargar (config.planingHeaderExpanded, sin persistir)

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
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector((state) => state.config.planingHeaderExpanded.clientData);
  const Chevron = isOpen ? ChevronDown : ChevronRight;

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => dispatch(setPlaningHeaderExpanded({ clientData: !isOpen }))}
          className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-dark-green transition-colors hover:bg-dark-green/10"
        >
          <Chevron className="size-4" aria-hidden />
          {t("data:planing.header.clientData")}
        </button>
        {!isOpen && <ClientSummary />}
      </div>

      {isOpen && (
        <>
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
        </>
      )}
    </section>
  );
};

/** Nota suelta del cliente, sin consulta. Se abre y se pliega con el mismo botón, como los datos del cliente.
 * Plegada sigue montada: lo escrito no se pierde al plegarla */
export const NewNoteSection = () => {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector((state) => state.config.planingHeaderExpanded.newNote);
  const setOpen = (newNote: boolean) => dispatch(setPlaningHeaderExpanded({ newNote }));
  const Chevron = isOpen ? ChevronDown : ChevronRight;

  return (
    <section className="flex flex-col gap-2">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setOpen(!isOpen)}
        className="flex w-fit items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-dark-green transition-colors hover:bg-dark-green/10"
      >
        <Chevron className="size-4" aria-hidden />
        {t("data:notes.new")}
      </button>
      <div className={isOpen ? undefined : "hidden"}>
        {/* El botón ya dice «Nueva nota»: sin repetirlo encima del texto */}
        <AddNoteForm appointmentId={null} showLabel={false} onSaved={() => setOpen(false)} />
      </div>
    </section>
  );
};
