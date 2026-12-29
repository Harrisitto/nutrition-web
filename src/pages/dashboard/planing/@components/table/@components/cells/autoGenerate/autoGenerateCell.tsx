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

const CellAutoGenerate = ({ cell, isEditing, isHighlighted }: CellProps) => {
  const { t } = useTranslation();
  const { open, close } = useTableActions();
  const date = cell.day;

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

      {isEditing && <AutoGenerateEditor date={date} onClose={close} />}
    </>
  );
};

export default memo(CellAutoGenerate);
