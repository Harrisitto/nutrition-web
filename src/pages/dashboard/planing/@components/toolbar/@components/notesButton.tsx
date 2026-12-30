import { useState } from "react";
import { useTranslation } from "react-i18next";
import { NotebookPen } from "lucide-react";
import { useFetchClientNotes } from "@src/services/tanstack/data/notes";
import { useAppSelector } from "@src/store/store";
import { AddNoteForm } from "@src/pages/dashboard/@components/notes/addNoteForm";
import { NoteItem } from "@src/pages/dashboard/@components/notes/noteItem";
import ModalShell from "@src/components/global/ModalShell";
import DialogButton from "./dialogButton";

// Las que se ven sin pedir más
const VISIBLE_NOTES = 3;

/** Cuántas notas tiene el cliente y, si las hay, cuántas son tareas sin completar */
const NotesSummary = () => {
  const { t } = useTranslation();
  const notes = useFetchClientNotes().data;
  if (!notes?.length) return null;

  const pendingTasks = notes.filter((note) => note.status === "pending").length;

  return (
    <>
      <span className="tabular-nums opacity-70">{notes.length}</span>
      {pendingTasks > 0 && (
        <span className="text-amber-600">{t("data:planing.header.notes.pendingTasks", { count: pendingTasks })}</span>
      )}
    </>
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

/** Notas del cliente en una ventana: se escriben y se ven en el mismo sitio. Al guardar una no se cierra, para verla en la lista */
const NotesButton = () => {
  const { t } = useTranslation();
  const clientId = useAppSelector((state) => state.config.selectedUserId);
  const shortcut = useAppSelector((state) => state.config.keyboardCommands.planingToolbar.openNotes);

  return (
    <DialogButton
      label={t("data:planing.header.notes.title")}
      title={t("data:planing.toolbar.notesTitle")}
      shortcut={shortcut}
      icon={<NotebookPen className="size-4" aria-hidden />}
      summary={<NotesSummary />}
    >
      {(close) => (
        // El clic fuera no cierra: se perdería lo escrito
        <ModalShell title={t("data:planing.toolbar.notesTitle")} onClose={close} closeOnBackdrop={false}>
          <div className="flex flex-col gap-3">
            <AddNoteForm appointmentId={null} autoFocus />
            {/* Por cliente: al cambiar vuelve a enseñar solo las últimas */}
            <NotesList key={clientId ?? ""} />
          </div>
        </ModalShell>
      )}
    </DialogButton>
  );
};

export default NotesButton;
