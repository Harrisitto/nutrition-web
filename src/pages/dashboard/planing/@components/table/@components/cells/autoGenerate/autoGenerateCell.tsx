import { memo } from "react";
import { useTranslation } from "react-i18next";
import {
  cellChipStyle,
  expandedRevealStyle,
  highlightRingStyle,
  overflowRevealStyle,
} from "../../../styles";
import { useTableActions } from "../../../context/actions";
import ExpandableCell from "../expandableCell";
import type { CellProps } from "../@shared/data";
import type { AutoGenerateCell } from "./data";

const CellAutoGenerate = ({ cell, isHighlighted }: CellProps<AutoGenerateCell>) => {
  const { t } = useTranslation();
  const { open } = useTableActions();

  return (
    <ExpandableCell isExpanded={isHighlighted}>
      <button
        type="button"
        onClick={() => open(cell)}
        className={`${cellChipStyle} ${overflowRevealStyle} text-dark-green hover:bg-fade-green/25 ${
          isHighlighted ? `${highlightRingStyle} ${expandedRevealStyle}` : ""
        }`}
      >
        {t("data:dashboardTable.autoGenerate.button")}
      </button>
    </ExpandableCell>
  );
};

export default memo(CellAutoGenerate);
