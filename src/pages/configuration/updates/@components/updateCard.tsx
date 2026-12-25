import { useTranslation } from "react-i18next";
import { cardStyle } from "@src/components/styles";
import { UpdateFeedback } from "@src/components/shared/updates/feedback";
import { useMarkUpdateSeen, type useFetchUpdatesByDateRange } from "@src/services/tanstack/data/updates";

type Update = NonNullable<
  ReturnType<typeof useFetchUpdatesByDateRange>["data"]
>[number];

export const UpdateCard = ({ update }: { update: Update }) => {
  const { t, i18n } = useTranslation();
  const { mutate: markSeen, isPending } = useMarkUpdateSeen();

  return (
    <article className={`${cardStyle} flex flex-col gap-3 p-5`}>
      <header className="flex items-center justify-between gap-3">
        {update.published_at && (
          <time
            dateTime={update.published_at}
            className="text-sm font-semibold text-text-title"
          >
            {new Date(update.published_at).toLocaleDateString(i18n.language)}
          </time>
        )}
        {!update.seen && (
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-nutrition-green px-2 py-0.5 text-xs font-semibold text-white">
              {t("data:updates.new")}
            </span>
            <button
              type="button"
              onClick={() => markSeen([update.update_id])}
              disabled={isPending}
              className="text-xs font-medium text-nutrition-green underline disabled:opacity-50"
            >
              {t("data:updates.markSeen")}
            </button>
          </div>
        )}
      </header>

      <ul className="flex flex-col gap-3">
        {update.nutri_update_changes.map((change) => (
          <li key={change.id} className="flex flex-col gap-1">
            <h3 className="text-sm font-semibold text-text-title">
              {change.title}
            </h3>
            <p className="whitespace-pre-line text-sm text-text-body">
              {change.body}
            </p>
          </li>
        ))}
      </ul>

      <UpdateFeedback
        key={update.update_id}
        updateId={update.update_id}
        initialRating={update.rating}
        initialComment={update.comment}
        submitLabel={t("data:updates.feedback.save")}
      />
    </article>
  );
};
