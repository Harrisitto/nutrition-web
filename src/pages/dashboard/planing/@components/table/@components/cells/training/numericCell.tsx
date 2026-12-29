import { memo } from "react";
import NumericEditor from "../../inputs/default/numericInput";
import {
  cellChipStyle,
  expandedRevealStyle,
  highlightRingStyle,
  overflowRevealStyle,
} from "../../../styles";
import { useTableActions } from "../../../context/actions";
import ExpandableCell from "../expandableCell";
import type { CellProps } from "../@shared/data";
import type { NumericCell } from "./data";

const CellNumeric = ({ cell, isEditing, isHighlighted }: CellProps<NumericCell>) => {
  const actions = useTableActions();
  const { open, close } = actions;
  const date = cell.day;
  const numericValue = Number(cell.value) || 0;

  return (
    <>
      <ExpandableCell isExpanded={isHighlighted}>
        <button
          type="button"
          onClick={() => open(cell)}
          className={`${cellChipStyle} ${overflowRevealStyle} text-dark-green ${
            isHighlighted ? `${highlightRingStyle} ${expandedRevealStyle}` : ""
          }`}
        >
          {cell.value !== "" ? cell.value : "-"}
        </button>
      </ExpandableCell>

      {isEditing && (
        <NumericEditor
          title={`${cell.row.label} (${date.save()})`}
          initialValue={numericValue}
          onSave={(val) => {
            cell.save(val, actions);
            close(cell);
          }}
          onClose={() => close(cell)}
        />
      )}
    </>
  );
};

export default memo(CellNumeric);
