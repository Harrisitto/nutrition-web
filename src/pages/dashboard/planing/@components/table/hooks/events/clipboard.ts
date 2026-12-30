import { useEffect, useState } from "react";
import { isShortcutEvent, matchesCommand } from "@src/helpers/keyboard";
import { useAppSelector } from "@src/store/store";
import { useNotification } from "@src/store/slices/notification/hook";
import type { Cell } from "../../@components/cells/@shared/data";
import type { TableActions } from "../../context/actions";

interface CopiedCell {
  cell: Cell;
  /** Ya se ha pegado: ClipboardBadge deja de mostrarlo, pero se puede seguir pegando en otras celdas */
  isPasted: boolean;
}

/**
 * Copiar (tecla `copyCell`, por defecto "c") y pegar (`pasteCell`, por defecto "v") en la celda `target`: la de
 * debajo del ratón o, si no hay, la resaltada. Qué se copia y cómo se pega lo dice cada `Cell` (`canCopy`, `accepts`, `copyTo`)
 */
const useCellClipboard = ({
  target,
  select,
  isEditorOpen,
  actions,
}: {
  /** null: ni ratón ni celda resaltada, así que no se copia ni se pega */
  target: Cell | null;
  /** Resalta `target` al copiarla o pegar en ella */
  select: (cell: Cell) => void;
  isEditorOpen: boolean;
  actions: TableActions;
}) => {
  const { copyCell, pasteCell, exitCell } = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation,
  );
  const { add: addNotification } = useNotification();
  // En estado (no en un ref) para mostrarlo en ClipboardBadge
  const [copied, setCopied] = useState<CopiedCell | null>(null);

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

      if (!target) return;
      e.preventDefault();

      if (isKey(copyCell)) {
        // ClipboardBadge ya muestra lo copiado: no hace falta aviso
        if (!target.canCopy) return;
        setCopied({ cell: target, isPasted: false });
        select(target);
        return;
      }

      if (!copied) return;
      if (!target.accepts(copied.cell)) {
        addNotification({ type: "error", message: "data:dashboardTable.actions.cannotPasteHere" });
        return;
      }
      if (target.id === copied.cell.id) return;
      copied.cell.copyTo([target], actions, e.shiftKey);
      setCopied({ ...copied, isPasted: true });
      select(target);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isEditorOpen,
    copyCell,
    pasteCell,
    exitCell,
    target,
    select,
    actions,
    addNotification,
    copied,
  ]);

  // Para ClipboardBadge: lo copiado, hasta que se pega, y la celda en la que se pegaría
  return {
    from: copied && !copied.isPasted ? copied.cell : null,
    to: copied && target?.accepts(copied.cell) ? target : null,
    /** Para la leyenda: lo que pegaría la tecla en `target`, aunque ya se haya pegado en otra */
    pasteFrom:
      copied && target && target.id !== copied.cell.id && target.accepts(copied.cell) ? copied.cell : null,
  };
};

export default useCellClipboard;
