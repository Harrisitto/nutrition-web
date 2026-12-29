import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { DocumentTypeIcon } from "@src/components/global/DocumentTypeIcon";
import { useFetchMyDocuments } from "@src/services/tanstack/data/documents";
import SelectEditor from "../../../inputs/default/selectInput";
import { useTableActions } from "../../../../context/actions";
import type { CellEditorProps } from "../../@shared/data";
import type { DocumentCell } from "../data";

const CLEAR_DOCUMENT_OPTION = "__clear_document__";

type DocumentOption = { id: string; name: string; document_type?: string };

/** Elige uno de los documentos del nutricionista y lo adjunta al día de la celda (`DocumentCell.save`) */
const DocumentSelectEditor = ({ cell, onClose }: CellEditorProps<DocumentCell>) => {
  const { t } = useTranslation();
  const documentsQuery = useFetchMyDocuments();
  const actions = useTableActions();

  const clearOption = useMemo<DocumentOption>(
    () => ({ id: CLEAR_DOCUMENT_OPTION, name: t("system:messages.clear") }),
    [t],
  );

  const options = useMemo<DocumentOption[]>(
    () => [clearOption, ...(documentsQuery.data ?? [])],
    [clearOption, documentsQuery.data],
  );

  const initialValue =
    options.find((option) => option.id === cell.documentId) ?? clearOption;

  const handleSave = (selected: DocumentOption) => {
    cell.save(selected.id === CLEAR_DOCUMENT_OPTION ? null : selected.id, actions);
    onClose();
  };

  return (
    <SelectEditor<DocumentOption>
      title={t("data:dashboardTable.documentRow.select")}
      options={options}
      initialValue={initialValue}
      getOptionId={(option) => option.id}
      getOptionLabel={(option) => option.name}
      onSave={handleSave}
      onClose={onClose}
      searchable
      listFooter={
        documentsQuery.data?.length === 0 ? (
          <p className="p-2 text-center text-xs text-text-muted">
            {t("data:dashboardTable.documentRow.empty")}
          </p>
        ) : undefined
      }
      renderOption={(option) => (
        <div className="flex w-full items-center gap-2">
          {option.document_type && (
            <DocumentTypeIcon
              documentType={option.document_type}
              size={16}
              className="shrink-0 text-nutrition-green"
            />
          )}
          <p className="truncate text-sm font-semibold text-dark-green">{option.name}</p>
        </div>
      )}
    />
  );
};

export default DocumentSelectEditor;
