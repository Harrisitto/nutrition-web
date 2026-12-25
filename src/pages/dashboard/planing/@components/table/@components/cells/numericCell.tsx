import type FromDate from "@src/helpers/dates";
import type { RowInfo } from "../../rowInfo";
import NumericEditor from "../inputs/default/numericInput";
import {
  cellChipStyle,
  expandedRevealStyle,
  highlightRingStyle,
  overflowRevealStyle,
} from "../../styles";
import ExpandableCell from "./expandableCell";

interface CellNumericProps {
  rowInfo: RowInfo;
  date: FromDate;
  cellValue: string | number;
  isEditing: boolean;
  isHighlighted: boolean;
  openEditor: () => void;
  closeEditor: () => void;
  onSave: (value: number) => void;
}

const CellNumeric = ({
  rowInfo,
  date,
  cellValue,
  isEditing,
  isHighlighted,
  openEditor,
  closeEditor,
  onSave,
}: CellNumericProps) => {
  const numericValue =
    typeof cellValue === "number" ? cellValue : Number(cellValue) || 0;

  return (
    <>
      <ExpandableCell isExpanded={isHighlighted}>
        <button
          type="button"
          onClick={openEditor}
          className={`${cellChipStyle} ${overflowRevealStyle} text-dark-green ${
            isHighlighted ? `${highlightRingStyle} ${expandedRevealStyle}` : ""
          }`}
        >
          {cellValue !== "" && cellValue !== undefined ? cellValue : "-"}
        </button>
      </ExpandableCell>

      {isEditing && (
        <NumericEditor
          title={`${rowInfo.label} (${date.save()})`}
          initialValue={numericValue}
          onSave={(val) => {
            rowInfo.map.set(date.save(), val);
            onSave(val);
            closeEditor();
          }}
          onClose={closeEditor}
        />
      )}
    </>
  );
};

export default CellNumeric;
