import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cardStyle, primaryButtonStyle } from "@src/components/styles";
import { useFetchUnseenUpdates, useMarkUpdateSeen } from "@src/services/tanstack/data/updates";
import { UpdateFeedback } from "@src/components/shared/updates/feedback";

type Update = NonNullable<
  ReturnType<typeof useFetchUnseenUpdates>["data"]
>[number];

const UpdatesFrame = ({
  subtitle,
  children,
}: {
  subtitle?: ReactNode;
  children: ReactNode;
}) => {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen items-center justify-center bg-white-green/40 p-4">
      <div className={`${cardStyle} flex w-full max-w-lg flex-col gap-5 p-8`}>
        <header className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-text-title">
            {t("data:updates.feedback.title")}
          </h1>
          {subtitle}
        </header>

        {children}
      </div>
    </div>
  );
};

const UpdateDate = ({ date }: { date: string }) => {
  const { i18n } = useTranslation();
  return (
    <time dateTime={date} className="text-sm text-text-muted">
      {new Date(date).toLocaleDateString(i18n.language)}
    </time>
  );
};

const UpdateChanges = ({
  changes,
  heading: Heading,
}: {
  changes: Update["nutri_update_changes"];
  heading: "h2" | "h3";
}) => (
  <ul className="flex flex-col gap-3">
    {changes.map((change) => (
      <li key={change.id} className="flex flex-col gap-1">
        <Heading className="text-sm font-semibold text-text-title">
          {change.title}
        </Heading>
        <p className="whitespace-pre-line text-sm text-text-body">
          {change.body}
        </p>
      </li>
    ))}
  </ul>
);

const UnseenUpdate = ({ update }: { update: Update }) => {
  const { t } = useTranslation();
  return (
    <UpdatesFrame
      subtitle={
        update.published_at && <UpdateDate date={update.published_at} />
      }
    >
      <UpdateChanges changes={update.nutri_update_changes} heading="h2" />

      <UpdateFeedback
        updateId={update.update_id}
        initialRating={update.rating}
        initialComment={update.comment}
        submitLabel={t("data:updates.feedback.submit")}
      />
    </UpdatesFrame>
  );
};

const UnseenUpdatesList = ({ updates }: { updates: Update[] }) => {
  const { t } = useTranslation();
  const { mutate: markSeen, isPending } = useMarkUpdateSeen();

  return (
    <UpdatesFrame>
      {updates.map((update) => (
        <section
          key={update.update_id}
          className="flex flex-col gap-3 border-t border-nutrition-green/20 pt-5"
        >
          {update.published_at && (
            <h2>
              <UpdateDate date={update.published_at} />
            </h2>
          )}
          <UpdateChanges changes={update.nutri_update_changes} heading="h3" />
        </section>
      ))}

      <button
        type="button"
        onClick={() => markSeen(updates.map((update) => update.update_id))}
        disabled={isPending}
        className={primaryButtonStyle}
      >
        {t("data:updates.feedback.submit")}
      </button>
    </UpdatesFrame>
  );
};

// Pantalla que bloquea el dashboard mientras haya novedades sin ver: si hay una, con nota y comentario;
// si hay varias, todas juntas (de la mas reciente a la mas antigua) y se marcan vistas a la vez
const ScreenUpdatesForm = () => {
  const updates = useFetchUnseenUpdates().data;

  if (!updates?.length) return null;

  if (updates.length > 1) return <UnseenUpdatesList updates={updates} />;

  // key: si cambia la novedad se reinician la nota y el comentario
  return <UnseenUpdate key={updates[0].update_id} update={updates[0]} />;
};

export default ScreenUpdatesForm;
