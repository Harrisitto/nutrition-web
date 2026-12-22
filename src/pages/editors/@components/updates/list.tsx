import { useTranslation } from "react-i18next";
import { Loader, Plus } from "lucide-react";
import { primaryButtonStyle } from "@src/components/styles";
import { ratingSummary, useEditorUpdates } from "@src/services/tanstack/data/editorUpdates";

// Novedades de la app con su valoración media; un clic abre el editor
export const UpdatesList = ({
  onSelect,
  onNew,
}: {
  onSelect: (id: number) => void;
  onNew: () => void;
}) => {
  const { t, i18n } = useTranslation();
  const { data: updates, isLoading, isError } = useEditorUpdates();

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button type="button" onClick={onNew} className={`${primaryButtonStyle} inline-flex items-center gap-1`}>
          <Plus size={16} />
          {t("data:databaseEditors.updates.new")}
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center p-8 text-nutrition-green">
          <Loader className="animate-spin" />
        </div>
      ) : isError ? (
        <p className="p-8 text-center text-sm text-red-700" role="alert">
          {t("data:databaseEditors.updates.loadError")}
        </p>
      ) : !updates?.length ? (
        <p className="p-8 text-center text-sm text-text-muted">{t("data:databaseEditors.updates.empty")}</p>
      ) : (
        <div className="w-full overflow-x-auto rounded-xl border border-nutrition-green/20 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="bg-white-green/60 text-left text-xs font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-3 py-2">{t("data:databaseEditors.updates.date")}</th>
                <th className="px-3 py-2">{t("data:databaseEditors.updates.firstChange")}</th>
                <th className="px-3 py-2 text-right">{t("data:databaseEditors.updates.changes")}</th>
                <th className="px-3 py-2 text-right">{t("data:databaseEditors.updates.averageRating")}</th>
              </tr>
            </thead>
            <tbody>
              {updates.map((update) => {
                const summary = ratingSummary(update.feedback);
                return (
                  <tr
                    key={update.id}
                    onClick={() => onSelect(update.id)}
                    className="cursor-pointer border-t border-nutrition-green/10 transition-colors hover:bg-white-green/50"
                  >
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums text-text-muted">
                      {new Date(update.publishedAt).toLocaleDateString(i18n.language)}
                    </td>
                    <td className="px-3 py-2 font-medium text-text-title">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect(update.id);
                        }}
                        className="text-left hover:underline"
                      >
                        {update.changes[0]?.text.es?.title ?? "-"}
                      </button>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{update.changes.length}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {summary
                        ? t("data:databaseEditors.updates.ratingSummary", {
                            average: Math.round(summary.average),
                            count: summary.count,
                          })
                        : "-"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
