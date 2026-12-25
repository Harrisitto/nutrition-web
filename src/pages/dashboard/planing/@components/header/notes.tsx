import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useFetchClientNotes } from "@src/services/tanstack/data/notes";
import { useAppSelector } from "@src/store/store";
import { AddNoteForm } from "@src/pages/dashboard/@components/notes/addNoteForm";
import { NoteItem } from "@src/pages/dashboard/@components/notes/noteItem";
import { HeaderSection } from "./section";

// Las que se ven sin pedir más, para que la tabla no baje demasiado
const VISIBLE_NOTES = 3;

/** Plegadas, cuántas notas tiene el cliente y cuántas son tareas sin completar */
const NotesSummary = () => {
  const { t } = useTranslation();
  const notes = useFetchClientNotes().data;
  if (!notes) return null;

  const pendingTasks = notes.filter((note) => note.status === "pending").length;

  return (
    <span className="flex items-baseline gap-2 text-xs text-text-muted">
      {notes.length === 0
        ? t("data:planing.header.notes.empty")
        : t("data:planing.header.notes.count", { count: notes.length })}
      {pendingTasks > 0 && (
        <span className="font-semibold text-amber-600">
          {t("data:planing.header.notes.pendingTasks", { count: pendingTasks })}
        </span>
      )}
    </span>
  );
};

/** Las últimas notas del cliente, con o sin consulta; se editan, se completan y se eliminan aquí mismo */
const NotesList = () => {
  const { t } = useTranslation();
  const [showAll, setShowAll] = useState(false);
  const notesQuery = useFetchClientNotes();

  if (notesQuery.isError) {
    return (
      <p className="text-sm text-red-500" role="alert">
        {t("data:planing.header.notes.loadError")}
      </p>
    );
  }
  const notes = notesQuery.data;
  if (!notes) return null;
  if (notes.length === 0) {
    return <p className="text-sm text-text-muted">{t("data:planing.header.notes.empty")}</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto">
        {(showAll ? notes : notes.slice(0, VISIBLE_NOTES)).map((note) => (
          <li key={note.id}>
            <NoteItem note={note} showDay />
          </li>
        ))}
      </ul>
      {notes.length > VISIBLE_NOTES && (
        <button
          type="button"
          onClick={() => setShowAll(!showAll)}
          className="w-fit rounded-lg px-2 py-1 text-xs font-semibold text-nutrition-green transition-colors hover:bg-dark-green/10"
        >
          {showAll
            ? t("data:planing.header.notes.showLess")
            : t("data:planing.header.notes.showAll", { count: notes.length })}
        </button>
      )}
    </div>
  );
};

/** Notas del cliente: se escriben y se ven en el mismo sitio. Al guardar una no se pliega, para verla en la lista.
 * Plegada sigue montada: lo escrito no se pierde al plegarla */
export const NotesSection = () => {
  const { t } = useTranslation();
  const clientId = useAppSelector((state) => state.config.selectedUserId);

  return (
    <HeaderSection sectionKey="notes" title={t("data:planing.header.notes.title")} summary={<NotesSummary />} keepMounted>
      <div className="flex flex-col gap-3">
        <AddNoteForm appointmentId={null} />
        {/* Por cliente: al cambiar vuelve a enseñar solo las últimas */}
        <NotesList key={clientId ?? ""} />
      </div>
    </HeaderSection>
  );
};
