import { useTranslation } from "react-i18next";
import { cardStyle } from "@src/components/styles";
import { ratingSummary, type EditorUpdateFeedback } from "@src/services/tanstack/data/editorUpdates";
import { sectionTitleStyle } from "../styles";

// Lo que han opinado los nutricionistas de una novedad (solo lectura): resumen y comentarios
export const UpdateFeedbackList = ({ feedback }: { feedback: EditorUpdateFeedback[] }) => {
  const { t, i18n } = useTranslation();
  const summary = ratingSummary(feedback);
  const seen = feedback.filter((f) => f.seen).length;
  const comments = feedback.filter((f) => f.comment?.trim());

  return (
    <section className={`${cardStyle} space-y-3 p-5`}>
      <h2 className={sectionTitleStyle}>{t("data:databaseEditors.updates.feedback.title")}</h2>
      <p className="text-sm text-text-body">
        {summary
          ? t("data:databaseEditors.updates.ratingSummary", { average: Math.round(summary.average), count: summary.count })
          : t("data:databaseEditors.updates.feedback.noRatings")}
        {" · "}
        {t("data:databaseEditors.updates.feedback.seen", { count: seen })}
      </p>
      {comments.length > 0 && (
        <ul className="space-y-2">
          {comments.map((f) => (
            <li key={f.nutriId} className="rounded-lg bg-white-green/50 p-3 text-sm">
              <p className="whitespace-pre-line text-text-body">{f.comment}</p>
              <p className="mt-1 text-xs text-text-muted">
                {f.rating !== null && `${f.rating}/100 · `}
                {new Date(f.updatedAt).toLocaleDateString(i18n.language)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
