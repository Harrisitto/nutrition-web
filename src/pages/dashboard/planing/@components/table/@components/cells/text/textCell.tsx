import { memo } from "react";
import { useTranslation } from "react-i18next";
import TextEditor from "../../inputs/default/textInput";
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

const CellText = ({ cell, isEditing, isHighlighted }: CellProps<TextCell>) => {
  const { t } = useTranslation();
  const actions = useTableActions();
  const { open, close } = actions;
  const date = cell.day;

  return (
    <>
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

      {isEditing && (
        <TextEditor
          title={`${cell.row.label} (${date.save()})`}
          initialValue={cell.value}
          placeholder={cell.row.placeholder}
          onSave={(val) => {
            cell.save(val, actions);
            close(cell);
          }}
          onClose={() => close(cell)}
          validate={(val) =>
            cell.isValid(val) ? null : t("data:dashboardTable.customUrlRow.invalidUrl")
          }
        />
      )}
    </>
  );
};

export default memo(CellText);
