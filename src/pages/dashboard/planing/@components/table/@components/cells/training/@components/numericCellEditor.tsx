import NumericEditor from "../../../inputs/default/numericInput";
import { useTableActions } from "../../../../context/actions";
import type { CellEditorProps } from "../../@shared/data";
import type { NumericCell } from "../data";

const NumericCellEditor = ({ cell, onClose }: CellEditorProps<NumericCell>) => {
  const actions = useTableActions();

  return (
    <NumericEditor
      title={`${cell.row.label} (${cell.day.save()})`}
      initialValue={Number(cell.value) || 0}
      onSave={(val) => cell.save(val, actions)}
      onClose={onClose}
    />
  );
};

export default NumericCellEditor;
