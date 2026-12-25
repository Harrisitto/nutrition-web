import type { ReactNode } from "react";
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
  /** Editor propio de la fila; si no se pasa, sólo se edita el valor en memoria */
  editor?: ReactNode;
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
  editor,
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

      {isEditing &&
        (editor ?? (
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
        ))}
    </>
  );
};

export default CellNumeric;
