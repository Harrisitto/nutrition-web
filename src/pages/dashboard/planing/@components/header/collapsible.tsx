import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import { useFetchDiets } from "@src/services/tanstack/data/diets";
import { useFetchSingleUser } from "@src/services/tanstack/user/profile";
import { useAppDispatch, useAppSelector } from "@src/store/store";
import { setPlaningHeaderExpanded } from "@src/store/slices/config/store";
import { AddNoteForm } from "../../../@components/notes/addNoteForm";
import ChartsAppointmentProgress from "../appointmentProgress";
import { Diet, Email, Goal, LastSeen, Phone, Weight } from "./fields";
import { useThisWeekWeight } from "./hooks";

// Los dos bloques de la cabecera salen plegados al entrar, para que la tabla quede cerca del calendario. Si se abren,
// siguen abiertos aunque se cambie de cliente, hasta recargar (config.planingHeaderExpanded, sin persistir)

const SummaryItem = ({ label, children }: { label: string; children: ReactNode }) => (
  <span className="flex min-w-0 items-baseline gap-1.5">
    <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-text-muted">{label}</span>
    <span className="truncate text-xs font-semibold text-text-body">{children}</span>
  </span>
);

/** Plegados, solo el peso, el objetivo y la dieta: lo que se mira al planificar (los g/kg salen del peso) */
const ClientSummary = () => {
  const { t } = useTranslation();
  const client = useFetchSingleUser().data;
  const weight = useThisWeekWeight().data;
  const diets = useFetchDiets().data;
  if (!client) return null;

  const diet = client.diet_id
    ? diets?.find((d) => d.id === client.diet_id)?.name || t("data:diets.list.untitled")
    : t("data:diets.client.none");

  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-5 gap-y-1">
      <SummaryItem label={t("data:dashboardTable.userInfo.weight")}>{weight ? `${weight} kg` : "—"}</SummaryItem>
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

/** Nota suelta del cliente, sin consulta. Plegada sigue montada: lo escrito no se pierde al plegarla */
export const NewNoteSection = () => {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector((state) => state.config.planingHeaderExpanded.newNote);
  const setOpen = (newNote: boolean) => dispatch(setPlaningHeaderExpanded({ newNote }));

  return (
    <section>
      {!isOpen && (
        <button
          type="button"
          aria-expanded={false}
          onClick={() => setOpen(true)}
          className="flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-dark-green transition-colors hover:bg-dark-green/10"
        >
          <Plus className="size-4" aria-hidden />
          {t("data:notes.new")}
        </button>
      )}
      <div className={isOpen ? "relative" : "hidden"}>
        <button
          type="button"
          aria-expanded
          aria-label={t("data:planing.header.foldNote")}
          title={t("data:planing.header.foldNote")}
          onClick={() => setOpen(false)}
          className="absolute right-0 top-0 rounded p-1 text-dark-green/60 transition-colors hover:bg-dark-green/10 hover:text-dark-green"
        >
          <ChevronDown className="size-4 rotate-180" aria-hidden />
        </button>
        <AddNoteForm appointmentId={null} onSaved={() => setOpen(false)} />
      </div>
    </section>
  );
};
