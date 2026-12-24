import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader, Plus } from "lucide-react";
import { primaryButtonStyle } from "@src/components/styles";
import { normalizeSearch } from "@src/components/shared/recipes/helpers";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { localizedText, useEditorTypes, type EditorTypeStatus } from "@src/services/tanstack/data/editorRecipeTypes";
import { fieldStyle, statusBadgeStyle } from "../styles";

const STATUSES: EditorTypeStatus[] = ["published", "draft", "retired"];

// Tipos de comida, con buscador por nombre o comentario y filtro por estado; un clic abre el editor
export const TypesList = ({ onSelect, onNew }: { onSelect: (id: number) => void; onNew: () => void }) => {
  const { t } = useTranslation();
  const language = useLanguageCode();
  const [searchStr, setSearchStr] = useState("");
  const [status, setStatus] = useState<EditorTypeStatus | "">("");
  const { data: types, isLoading, isError } = useEditorTypes();

  const filtered = useMemo(() => {
    const search = normalizeSearch(searchStr.trim());
    return (types ?? [])
      .map((type) => ({
        ...type,
        label: localizedText(type.name, language) || String(type.id),
        note: localizedText(type.comment, language),
      }))
      .filter(
        (type) =>
          (!search || normalizeSearch(type.label).includes(search) || normalizeSearch(type.note).includes(search)) &&
          (!status || type.status === status),
      );
  }, [types, language, searchStr, status]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={searchStr}
          onChange={(e) => setSearchStr(e.target.value)}
          placeholder={t("data:databaseEditors.types.search")}
          className={`${fieldStyle} flex-1`}
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as EditorTypeStatus | "")}
          aria-label={t("data:databaseEditors.types.allStatuses")}
          className={fieldStyle}
        >
          <option value="">{t("data:databaseEditors.types.allStatuses")}</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {t(`data:databaseEditors.types.statusFilter.${value}`)}
            </option>
          ))}
        </select>
        <button type="button" onClick={onNew} className={`${primaryButtonStyle} inline-flex items-center gap-1`}>
          <Plus size={16} />
          {t("data:databaseEditors.types.new")}
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center p-8 text-nutrition-green">
          <Loader className="animate-spin" />
        </div>
      ) : isError ? (
        <p className="p-8 text-center text-sm text-red-700" role="alert">
          {t("data:databaseEditors.types.loadError")}
        </p>
      ) : !filtered.length ? (
        <p className="p-8 text-center text-sm text-text-muted">{t("data:databaseEditors.types.empty")}</p>
      ) : (
        <div className="w-full overflow-x-auto rounded-xl border border-nutrition-green/20 bg-white shadow-sm">
          <p className="px-3 pt-2 text-xs text-text-muted">
            {t("data:databaseEditors.types.count", { count: filtered.length })}
          </p>
          <table className="w-full text-sm">
            <thead className="bg-white-green/60 text-left text-xs font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-3 py-2">{t("data:databaseEditors.types.id")}</th>
                <th className="px-3 py-2">{t("data:databaseEditors.types.name")}</th>
                <th className="px-3 py-2 text-right">{t("data:databaseEditors.types.carbs")}</th>
                <th className="px-3 py-2 text-right">{t("data:databaseEditors.types.protein")}</th>
                <th className="px-3 py-2 text-right">{t("data:databaseEditors.types.fat")}</th>
                <th className="px-3 py-2 text-right">{t("data:databaseEditors.types.kcal")}</th>
                <th className="px-3 py-2 text-right">{t("data:databaseEditors.types.statusColumn")}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((type) => (
                <tr
                  key={type.id}
                  onClick={() => onSelect(type.id)}
                  className="cursor-pointer border-t border-nutrition-green/10 transition-colors hover:bg-white-green/50"
                >
                  <td className="px-3 py-2 tabular-nums text-text-muted">{type.id}</td>
                  <td className="px-3 py-2 font-medium text-text-title">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelect(type.id);
                      }}
                      className="text-left hover:underline"
                    >
                      {type.label}
                    </button>
                    {type.note && <p className="text-xs font-normal text-text-muted">{type.note}</p>}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{type.hc}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{type.prot}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{type.fat}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{type.kcal}</td>
                  <td className="px-3 py-2 text-right">
                    <span className={statusBadgeStyle[type.status]}>
                      {t(`data:databaseEditors.types.status.${type.status}`)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
