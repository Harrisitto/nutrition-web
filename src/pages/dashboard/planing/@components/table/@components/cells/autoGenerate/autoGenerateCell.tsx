import { memo } from "react";
import { useTranslation } from "react-i18next";
import AutoGenerateEditor from "./@components/autoGenerateInput";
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

const CellAutoGenerate = ({ cell, isEditing, isHighlighted }: CellProps<AutoGenerateCell>) => {
  const { t } = useTranslation();
  const { open, close } = useTableActions();

  return (
    <>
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

      {isEditing && <AutoGenerateEditor cell={cell} onClose={() => close(cell)} />}
    </>
  );
};

export default memo(CellAutoGenerate);
