import { useTranslation } from "react-i18next";
import TextEditor from "../../../inputs/default/textInput";
import { useTableActions } from "../../../../context/actions";
import type { CellEditorProps } from "../../@shared/data";
import type { TextCell } from "../data";

const TextCellEditor = ({ cell, onClose }: CellEditorProps<TextCell>) => {
  const { t } = useTranslation();
  const actions = useTableActions();

  return (
    <TextEditor
      title={`${cell.row.label} (${cell.day.save()})`}
      initialValue={cell.value}
      placeholder={cell.row.placeholder}
      onSave={(val) => cell.save(val, actions)}
      onClose={onClose}
      validate={(val) => (cell.isValid(val) ? null : t("data:dashboardTable.customUrlRow.invalidUrl"))}
    />
  );
};

export default TextCellEditor;
