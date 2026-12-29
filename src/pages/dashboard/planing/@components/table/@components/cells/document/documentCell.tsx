import { memo } from "react";
import { useTranslation } from "react-i18next";
import { DocumentTypeIcon } from "@src/components/global/DocumentTypeIcon";
import { useFetchMyDocuments } from "@src/services/tanstack/data/documents";
import DocumentSelectEditor from "./@components/documentSelectInput";
import {
  cellChipStyle,
  expandedRevealStyle,
  highlightRingStyle,
  overflowRevealStyle,
} from "../../../styles";
import { useTableActions } from "../../../context/actions";
import ExpandableCell from "../expandableCell";
import type { CellProps } from "../@shared/data";
import type { DocumentCell } from "./data";

const CellDocument = ({ cell, isEditing, isHighlighted }: CellProps<DocumentCell>) => {
  const { t } = useTranslation();
  const { open, close } = useTableActions();
  const { documentId } = cell;
  const date = cell.day;
  // Misma query que el selector: la caché la comparten todas las celdas de la fila
  const { data: documents } = useFetchMyDocuments();
  const document = documentId
    ? documents?.find((doc) => doc.id === documentId)
    : undefined;
  // Un documento de un nutricionista anterior (copiado con user_planning_days_clone_week) no está en la lista
  const label = document?.name ?? (documentId ? t("data:dashboardTable.documentRow.other") : "-");

  return (
    <>
      <ExpandableCell isExpanded={isHighlighted}>
        <button
          type="button"
          onClick={() => open(cell)}
          className={`${cellChipStyle} ${overflowRevealStyle} flex items-center justify-center gap-1 text-dark-green ${
            isHighlighted ? `${highlightRingStyle} ${expandedRevealStyle}` : ""
          }`}
        >
          {document && (
            <DocumentTypeIcon
              documentType={document.document_type}
              size={14}
              className="shrink-0 text-nutrition-green"
            />
          )}
          <span className="truncate">{label}</span>
        </button>
      </ExpandableCell>

      {isEditing && (
        <DocumentSelectEditor
          date={date}
          currentDocumentId={documentId}
          onClose={close}
        />
      )}
    </>
  );
};

export default memo(CellDocument);
