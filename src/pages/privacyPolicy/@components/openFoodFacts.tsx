import { Trans, useTranslation } from "react-i18next";

const linkClass = "underline text-text-title hover:opacity-80";

const ExternalLink = ({ href, label }: { href: string; label: string }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
    {label}
  </a>
);

export const OpenFoodFactsAttribution = () => {
  const { t } = useTranslation();

  const components = {
    offLink: (
      <ExternalLink
        href="https://openfoodfacts.org"
        label={t("system:privacyPolicy.offLinks.off")}
      />
    ),
    odblLink: (
      <ExternalLink
        href="https://opendatacommons.org/licenses/odbl/1-0/"
        label={t("system:privacyPolicy.offLinks.odbl")}
      />
    ),
    dbclLink: (
      <ExternalLink
        href="https://opendatacommons.org/licenses/dbcl/1-0/"
        label={t("system:privacyPolicy.offLinks.dbcl")}
      />
    ),
    ccLink: (
      <ExternalLink
        href="https://creativecommons.org/licenses/by-sa/4.0/"
        label={t("system:privacyPolicy.offLinks.cc")}
      />
    ),
  };

  const sourceLink = (
    <ExternalLink
      href="https://github.com/Harrisitto/ezfood-open-food-facts"
      label={t("system:privacyPolicy.offLinks.source")}
    />
  );

  return (
    <section className="px-10 pb-10 text-text-body">
      <h2 className="text-2xl font-bold text-text-title mb-3">
        {t("system:privacyPolicy.offTitle")}
      </h2>
      <p className="mb-2 leading-relaxed">
        <Trans
          i18nKey="system:privacyPolicy.offData"
          components={{
            offLink: components.offLink,
            odblLink: components.odblLink,
            dbclLink: components.dbclLink,
          }}
        />
      </p>
      <p className="mb-2 leading-relaxed">
        <Trans
          i18nKey="system:privacyPolicy.offImages"
          components={{ ccLink: components.ccLink }}
        />
      </p>
      <p className="leading-relaxed">
        <Trans
          i18nKey="system:privacyPolicy.offSource"
          components={{ sourceLink }}
        />
      </p>
    </section>
  );
};
