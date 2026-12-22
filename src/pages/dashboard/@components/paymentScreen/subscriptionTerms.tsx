import { useTranslation } from "react-i18next";

/**
 * Billing terms shown next to every subscribe button (payment screen and free plan banner):
 * monthly, renews automatically, how the fee is calculated and how to cancel.
 */
export const SubscriptionTerms = () => {
  const { t } = useTranslation();

  return (
    <p className="mt-3 text-xs text-gray-500">{t("data:payment.terms")}</p>
  );
};
