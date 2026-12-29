import { useRef, type ComponentType } from "react";
import CellPresetDay from "./preset/presetCell";
import CellAutoGenerate from "./autoGenerate/autoGenerateCell";
import CellMeal from "./meal/mealCell";
import CellNumeric from "./training/numericCell";
import CellTrainingKcal from "./training/kcalCell";
import CellRace from "./race/raceCell";
import CellText from "./text/textCell";
import CellDocument from "./document/documentCell";
import PresetDayEditor from "./preset/@components/presetSelectInput";
import AutoGenerateEditor from "./autoGenerate/@components/autoGenerateInput";
import MealEditor from "./meal/@components/mealEditor";
import NumericCellEditor from "./training/@components/numericCellEditor";
import TextCellEditor from "./text/@components/textCellEditor";
import DocumentSelectEditor from "./document/@components/documentSelectInput";
import { ALL_IDS, type AllIdsValues, type CellEditorProps, type CellProps, type Row } from "./@shared/data";
import { useTableActions } from "../../context/actions";
import { useTableState } from "../../context/state";
import { dayIndexFromColumnId } from "../../dayColumn";

// Componente y editor de cada fila. Las cabeceras no tienen: no llegan a pintar celdas de día
const CELLS: Partial<
  Record<AllIdsValues, { Component: ComponentType<CellProps<never>>; Editor?: ComponentType<CellEditorProps<never>> }>
> = {
  [ALL_IDS.INPUT_PRESET]: { Component: CellPresetDay, Editor: PresetDayEditor },
  [ALL_IDS.INPUT_AUTO_GENERATE]: { Component: CellAutoGenerate, Editor: AutoGenerateEditor },
  [ALL_IDS.INPUT_MEAL]: { Component: CellMeal, Editor: MealEditor },
  [ALL_IDS.INPUT_TRAINING_HC]: { Component: CellNumeric, Editor: NumericCellEditor },
  [ALL_IDS.INPUT_TRAINING_KCAL]: { Component: CellTrainingKcal, Editor: NumericCellEditor },
  // Sin editor: la fila tiene acción
  [ALL_IDS.INPUT_RACES]: { Component: CellRace },
  [ALL_IDS.INPUT_COMMENTS]: { Component: CellText, Editor: TextCellEditor },
  [ALL_IDS.INPUT_EVENTS]: { Component: CellText, Editor: TextCellEditor },
  [ALL_IDS.INPUT_CUSTOM_URL]: { Component: CellText, Editor: TextCellEditor },
  [ALL_IDS.INPUT_DOCUMENT]: { Component: CellDocument, Editor: DocumentSelectEditor },
};

/**
 * `columnDef.cell` de las columnas de día. Es siempre el mismo componente y lo que cambia le llega por
 * contexto: FlexRender hace createElement(cell), y con una función nueva en cada render React remontaba
 * todas las celdas y perdía el estado de los editores
 */
const DayCell = ({
  row: { original: row },
  column,
}: {
  row: { original: Row };
  column: { id: string };
}) => {
  const { dayDates, selectedCellId, editing } = useTableState();
  const { close } = useTableActions();
  const cellRef = useRef<HTMLDivElement>(null);

  const date = dayDates[dayIndexFromColumnId(column.id)];
  const entry = CELLS[row.getRowId()];
  if (!date || !entry) return null;
  const { Component, Editor } = entry;
  const cellKey = row.getCellId(date.save());
  const session = editing?.cellId === cellKey ? editing : null;
  const isHighlighted = selectedCellId === cellKey && (!session || session.view?.isBesideCell === true);
  // `as never`: cada fila crea la celda que esperan su componente y su editor
  const cell = row.cell(date.save()) as never;

  // El editor va fuera del componente de la celda: los eventos de un portal suben por React y arrastrarían la
  // celda (DraggableCell)
  return (
    <>
      <div ref={cellRef}>
        <Component cell={cell} isEditing={!!session} isHighlighted={isHighlighted} />
      </div>
      {session && Editor && (
        <Editor cell={cell} view={session.view} cellRef={cellRef} onClose={() => close(session)} />
      )}
    </>
  );
};

export default DayCell;
