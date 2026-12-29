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
import type { TextCell } from "./data";

const CellText = ({ cell, isHighlighted }: CellProps<TextCell>) => {
  const { open } = useTableActions();

  return (
    <ExpandableCell isExpanded={isHighlighted}>
      <button
        type="button"
        onClick={() => open(cell)}
        className={`${cellChipStyle} ${overflowRevealStyle} text-left text-dark-green ${
          isHighlighted ? `${highlightRingStyle} ${expandedRevealStyle}` : ""
        }`}
      >
        {cell.value || "-"}
      </button>
    </ExpandableCell>
  );
};

export default memo(CellText);
