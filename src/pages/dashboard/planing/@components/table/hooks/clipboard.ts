import { useEffect, useState } from "react";
import { isShortcutEvent, matchesCommand } from "@src/helpers/keyboard";
import { useAppSelector } from "@src/store/store";
import { useNotification } from "@src/store/slices/notification/hook";
import type { Cell } from "../@components/cells/@shared/data";
import type { TableActions } from "../context/actions";

/**
 * Copiar (tecla `copyCell`, por defecto "c") y pegar (`pasteCell`, por defecto "v") la celda resaltada por la
 * navegación de teclado. Qué se copia y cómo se pega lo dice cada `Cell` (`canCopy`, `accepts`, `paste`)
 */
const useCellClipboard = ({
  selectedCell,
  isEditorOpen,
  actions,
}: {
  selectedCell: Cell | null;
  isEditorOpen: boolean;
  actions: TableActions;
}) => {
  const { copyCell, pasteCell, exitCell } = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation,
  );
  const { add: addNotification } = useNotification();
  // En estado (no en un ref) para mostrarlo en ClipboardBadge
  const [copied, setCopied] = useState<Cell | null>(null);

  useEffect(() => {
    if (isEditorOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isShortcutEvent(e)) return;

      const isKey = (command: string) => matchesCommand(e, command);
      // Con el editor cerrado, la tecla de salir vacía el portapapeles (ClipboardBadge no se puede pulsar)
      if (isKey(exitCell) && copied) {
        e.preventDefault();
        setCopied(null);
        return;
      }
      if (!isKey(copyCell) && !isKey(pasteCell)) return;

      if (!selectedCell) return;
      e.preventDefault();

      if (isKey(copyCell)) {
        // ClipboardBadge ya muestra lo copiado: no hace falta aviso
        if (selectedCell.canCopy) setCopied(selectedCell);
        return;
      }

      if (!copied) return;
      if (!selectedCell.accepts(copied)) {
        addNotification({ type: "error", message: "data:dashboardTable.actions.cannotPasteHere" });
        return;
      }
      // Sobre la misma celda, useCopyMeal y requestDayClone ya no hacen nada
      selectedCell.paste(copied, actions);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isEditorOpen,
    copyCell,
    pasteCell,
    exitCell,
    selectedCell,
    actions,
    addNotification,
    copied,
  ]);

  // Si lo copiado se puede pegar en la celda seleccionada (ClipboardBadge cambia de color)
  const canPaste = !!copied && !!selectedCell && selectedCell.accepts(copied);

  return { copied, canPaste };
};

export default useCellClipboard;
