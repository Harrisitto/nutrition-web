import { useTranslation } from "react-i18next";
import { cardStyle } from "@src/components/styles";
import { useFetchUnseenUpdates } from "@src/services/tanstack/data/updates";
import { UpdateFeedback } from "@src/components/shared/updates/feedback";

type Update = NonNullable<
  ReturnType<typeof useFetchUnseenUpdates>["data"]
>[number];

const UnseenUpdate = ({ update }: { update: Update }) => {
  const { t, i18n } = useTranslation();
  return (
    <div className="flex min-h-screen items-center justify-center bg-white-green/40 p-4">
      <div className={`${cardStyle} flex w-full max-w-lg flex-col gap-5 p-8`}>
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-text-title">
            {t("data:updates.feedback.title")}
          </h1>
          {update.published_at && (
            <time
              dateTime={update.published_at}
              className="text-sm text-text-muted"
            >
              {new Date(update.published_at).toLocaleDateString(i18n.language)}
            </time>
          )}
        </header>

        <ul className="flex flex-col gap-3">
          {update.nutri_update_changes.map((change) => (
            <li key={change.id} className="flex flex-col gap-1">
              <h2 className="text-sm font-semibold text-text-title">
                {change.title}
              </h2>
              <p className="whitespace-pre-line text-sm text-text-body">
                {change.body}
              </p>
            </li>
          ))}
        </ul>

        <UpdateFeedback
          updateId={update.update_id}
          initialRating={update.rating}
          initialComment={update.comment}
          submitLabel={t("data:updates.feedback.submit")}
        />
      </div>
    </div>
  );
};

// Pantalla que bloquea el dashboard mientras haya novedades sin ver: una a una, de la mas reciente a la mas antigua
const ScreenUpdatesForm = () => {
  const unseenUpdatesQ = useFetchUnseenUpdates();
  const update = unseenUpdatesQ.data?.[0];

  if (!update) return null;

  // key: al pasar a la siguiente novedad se reinician la nota y el comentario
  return <UnseenUpdate key={update.update_id} update={update} />;
};

export default ScreenUpdatesForm;
