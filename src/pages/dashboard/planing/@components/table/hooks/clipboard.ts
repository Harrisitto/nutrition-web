import { useCallback, useEffect, useMemo, useState } from "react";
import type FromDate from "@src/helpers/dates";
import { isShortcutEvent, matchesCommand } from "@src/helpers/keyboard";
import { useAppSelector } from "@src/store/store";
import { useNotification } from "@src/store/slices/notification/hook";
import { useMutatePlaning } from "@src/services/tanstack/user/planing";
import {
  ALL_IDS,
  MealRowInfo,
  TrainingHcRowInfo,
  type AllIdsValues,
  type RowInfo,
} from "../rowInfo";
import { useCopyMeal } from "./copyMeal";
import { useSaveTraining } from "./training";

/**
 * Celda copiada: su fila, su fecha y el valor que tenía al copiar. Comidas y días no usan `value`: al pegar,
 * la RPC copia lo que haya en ese momento en la celda de origen (igual que arrastrar)
 */
export interface CopiedCell {
  row: RowInfo;
  date: FromDate;
  value: string | number;
  /** Ya se ha pegado: ClipboardBadge deja de mostrarlo, pero se puede seguir pegando en otras celdas */
  isPasted: boolean;
}

type PasteHandler = (
  from: CopiedCell,
  to: { row: RowInfo; date: FromDate },
  /** Pegado con Mayús: una comida se copia tal cual, con su receta y su candado */
  withShift: boolean,
) => void;

/**
 * Copiar (tecla `copyCell`, por defecto "c") y pegar (`pasteCell`, por defecto "v") en la celda `target`: la de debajo
 * del ratón o, si no hay, la resaltada. Solo se copian las filas con un `PasteHandler` y solo se pega en una celda compatible
 * (`RowInfo.isSameCell`). Para que una fila nueva admita copiar/pegar basta con añadir su handler
 */
const useCellClipboard = ({
  editableRows,
  dayDates,
  target,
  selectTarget,
  isEditorOpen,
  cloneDay,
}: {
  editableRows: RowInfo[];
  dayDates: FromDate[];
  /** null: ni ratón ni celda resaltada, así que no se copia ni se pega */
  target: { row: number; col: number } | null;
  /** Resalta `target` al copiarla o pegar en ella */
  selectTarget: () => void;
  isEditorOpen: boolean;
  /** Pregunta qué recetas se mantienen, si hay alguna, y clona */
  cloneDay: (clone: { from: string; to: string[] }) => void;
}) => {
  const { copyCell, pasteCell, exitCell } = useAppSelector(
    (state) => state.config.keyboardCommands.tableNavigation,
  );
  const { add: addNotification } = useNotification();
  const { mutateAsync: savePlaning } = useMutatePlaning();
  const { saveTrainingKcal, saveTrainingHc } = useSaveTraining();
  const { copyMeal } = useCopyMeal();
  // En estado (no en un ref) para mostrarlo en ClipboardBadge
  const [copied, setCopied] = useState<CopiedCell | null>(null);

  // Cómo se pega en cada fila, por su id base
  const pasteHandlers = useMemo<Partial<Record<AllIdsValues, PasteHandler>>>(
    () => ({
      // Comida en cualquier comida
      [ALL_IDS.INPUT_MEAL]: (from, to, withShift) => {
        if (!(from.row instanceof MealRowInfo) || !(to.row instanceof MealRowInfo)) return;
        copyMeal({
          from: { date: from.date.save(), mealId: from.row.mealId },
          to: [{ date: to.date.save(), mealId: to.row.mealId }],
          keepRecipe: withShift,
        });
      },
      // Día (fila de presets): clona todas sus comidas
      [ALL_IDS.INPUT_PRESET]: (from, to) => {
        cloneDay({ from: from.date.save(), to: [to.date.save()] });
      },
      // Entreno: con el ajuste automático activo también reajusta las comidas del día
      [ALL_IDS.INPUT_TRAINING_KCAL]: (from, to) => {
        saveTrainingKcal(to.date, Number(from.value) || 0);
      },
      [ALL_IDS.INPUT_TRAINING_HC]: (from, to) => {
        if (!(to.row instanceof TrainingHcRowInfo)) return;
        const hc = Number(from.value) || 0;
        saveTrainingHc(to.date, to.row.getUpdatedArray(to.date.save(), hc));
      },
      [ALL_IDS.INPUT_COMMENTS]: (from, to) => {
        savePlaning({ date: to.date, comment: String(from.value) });
      },
      [ALL_IDS.INPUT_EVENTS]: (from, to) => {
        savePlaning({ date: to.date, event: String(from.value) });
      },
      [ALL_IDS.INPUT_CUSTOM_URL]: (from, to) => {
        savePlaning({ date: to.date, custom_url: String(from.value) || null });
      },
      [ALL_IDS.INPUT_DOCUMENT]: (from, to) => {
        savePlaning({ date: to.date, document_id: String(from.value) || null });
      },
    }),
    [copyMeal, cloneDay, saveTrainingKcal, saveTrainingHc, savePlaning],
  );

  // Si lo copiado se puede pegar en una celda de `row` (si no, ClipboardBadge no se muestra)
  const canPasteInto = useCallback(
    (row: RowInfo | undefined) =>
      !!copied && !!row && !!pasteHandlers[row.getRowId()] && copied.row.isSameCell(row),
    [copied, pasteHandlers],
  );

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
      if (!target || (!isKey(copyCell) && !isKey(pasteCell))) return;

      const row = editableRows[target.row];
      const date = dayDates[target.col];
      if (!row || !date) return;
      e.preventDefault();

      if (isKey(copyCell)) {
        if (!pasteHandlers[row.getRowId()]) return;
        const value = row.map.get(date.save()) ?? "";
        // Un hueco sin comida no tiene nada que copiar (como al arrastrar). No se mira `value`: es el tipo, y una
        // comida puede no tenerlo
        if (row instanceof MealRowInfo && !row.getMeal(date.save())) return;
        // ClipboardBadge ya muestra lo copiado: no hace falta aviso
        setCopied({ row, date, value, isPasted: false });
        selectTarget();
        return;
      }

      if (!copied) return;
      const paste = pasteHandlers[row.getRowId()];
      if (!paste || !canPasteInto(row)) {
        addNotification({ type: "error", message: "data:dashboardTable.actions.cannotPasteHere" });
        return;
      }
      if (row.getCellId(date.save()) === copied.row.getCellId(copied.date.save())) return;
      paste(copied, { row, date }, e.shiftKey);
      setCopied({ ...copied, isPasted: true });
      selectTarget();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isEditorOpen,
    copyCell,
    pasteCell,
    exitCell,
    editableRows,
    dayDates,
    target,
    selectTarget,
    pasteHandlers,
    addNotification,
    copied,
    canPasteInto,
  ]);

  return { copied, canPasteInto };
};

export default useCellClipboard;
