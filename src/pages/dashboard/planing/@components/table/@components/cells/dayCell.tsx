import type { ComponentType } from "react";
import CellPresetDay from "./preset/presetCell";
import CellAutoGenerate from "./autoGenerate/autoGenerateCell";
import CellMeal from "./meal/mealCell";
import CellNumeric from "./training/numericCell";
import CellTrainingKcal from "./training/kcalCell";
import CellRace from "./race/raceCell";
import CellText from "./text/textCell";
import CellDocument from "./document/documentCell";
import { ALL_IDS, type AllIdsValues, type CellProps, type Row } from "./@shared/data";
import { useTableState } from "../../context/state";
import { dayIndexFromColumnId } from "../../dayColumn";

// Componente de cada fila. Las cabeceras no tienen: no llegan a pintar celdas de día
const CELLS: Partial<Record<AllIdsValues, ComponentType<CellProps<never>>>> = {
  [ALL_IDS.INPUT_PRESET]: CellPresetDay,
  [ALL_IDS.INPUT_AUTO_GENERATE]: CellAutoGenerate,
  [ALL_IDS.INPUT_MEAL]: CellMeal,
  [ALL_IDS.INPUT_TRAINING_HC]: CellNumeric,
  [ALL_IDS.INPUT_TRAINING_KCAL]: CellTrainingKcal,
  [ALL_IDS.INPUT_RACES]: CellRace,
  [ALL_IDS.INPUT_COMMENTS]: CellText,
  [ALL_IDS.INPUT_EVENTS]: CellText,
  [ALL_IDS.INPUT_CUSTOM_URL]: CellText,
  [ALL_IDS.INPUT_DOCUMENT]: CellDocument,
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

  const date = dayDates[dayIndexFromColumnId(column.id)];
  const Component = CELLS[row.getRowId()];
  if (!date || !Component) return null;
  const cellKey = row.getCellId(date.save());
  const isEditing = editing?.cellId === cellKey;
  const view = isEditing ? editing.view : null;
  const isHighlighted = selectedCellId === cellKey && (!isEditing || view?.isBesideCell === true);

  // `as never`: cada fila crea la celda que espera su componente
  return (
    <Component
      cell={row.cell(date.save()) as never}
      isEditing={isEditing}
      view={view}
      isHighlighted={isHighlighted}
    />
  );
};

export default DayCell;
