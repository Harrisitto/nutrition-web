import { memo } from "react";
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

const CellNumeric = ({ cell, isHighlighted }: CellProps<NumericCell>) => {
  const { open } = useTableActions();

  return (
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
  );
};

export default memo(CellNumeric);
