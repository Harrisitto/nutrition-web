import { useTranslation } from "react-i18next";
import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES } from "@src/hooks/navigation/routes";
import NotFoundPage from "@src/pages/error/NotFoundPage";
import { isLegalOwnerComplete, legalOwner } from "./owner";

const PageLegalNotice = () => {
  const { t } = useTranslation();
  const { navigateTo } = useAppNavigation();

  // Nothing half-finished is published: without the owner's data this page does not exist
  if (!isLegalOwnerComplete) return <NotFoundPage />;

  const rows: { label: string; value: string | undefined | null; mail?: boolean }[] = [
    { label: t("data:legalNotice.name"), value: legalOwner.name },
    { label: t("data:legalNotice.taxId"), value: legalOwner.taxId },
    { label: t("data:legalNotice.address"), value: legalOwner.address },
    { label: t("data:legalNotice.email"), value: legalOwner.email, mail: true },
    { label: t("data:legalNotice.registry"), value: legalOwner.registry },
    {
      label: t("data:legalNotice.professionalInfo"),
      value: legalOwner.professionalInfo,
    },
  ];

  return (
    <div className="p-4 max-w-3xl mx-auto">
      <h1 className="text-3xl md:text-4xl font-extrabold text-text-title mb-6">
        {t("data:legalNotice.title")}
      </h1>

      <section className="mb-6">
        <h2 className="text-xl font-bold text-text-title mb-3">
          {t("data:legalNotice.ownerTitle")}
        </h2>
        <dl className="space-y-2 text-text-body">
          {rows
            .filter((row) => row.value)
            .map((row) => (
              <div key={row.label}>
                <dt className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                  {row.label}
                </dt>
                <dd>
                  {row.mail ? (
                    <a
                      href={`mailto:${legalOwner.email}`}
                      className="underline"
                    >
                      {row.value}
                    </a>
                  ) : (
                    row.value
                  )}
                </dd>
              </div>
            ))}
        </dl>
      </section>

      <section className="mb-6">
        <h2 className="text-xl font-bold text-text-title mb-3">
          {t("data:legalNotice.purposeTitle")}
        </h2>
        <p className="text-text-body">{t("data:legalNotice.purposeText")}</p>
      </section>

      <p className="text-text-body">
        {t("data:legalNotice.privacyText")}{" "}
        <button
          type="button"
          onClick={() => navigateTo(APP_ROUTES.PRIVACY_POLICY)}
          className="underline"
        >
          {t("data:legalNotice.privacyLink")}
        </button>
      </p>
    </div>
  );
};

export default PageLegalNotice;
