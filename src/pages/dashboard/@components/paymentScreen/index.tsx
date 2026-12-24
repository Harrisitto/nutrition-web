import { useTranslation } from "react-i18next";
import { useRedirectToCheckout } from "./@queries/redirectCheckout";
import { SubscriptionTerms } from "./subscriptionTerms";
import {
  DeleteAccount,
  DownloadData,
  ManageSubscription,
  SignOut,
} from "@src/pages/configuration/authManagement/components/buttons";
import { useFetchSubscriptionStatus } from "@src/pages/dashboard/@queries/subscriptionStatus";

const PaymentRequiredPage = () => {
  const { t } = useTranslation();
  const { loading, handleCheckout } = useRedirectToCheckout();
  const { data: status } = useFetchSubscriptionStatus();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="bg-white p-8 rounded-xl shadow-lg text-center max-w-md w-full border border-gray-100">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          {t("data:payment.title")}
        </h2>
        {/* blocked: mas clientes de los del plan gratis y sin Stripe (p. ej. cancelo) */}
        {status?.plan === "blocked" ? (
          <p className="text-gray-600 mb-6">
            {t("data:payment.blocked", {
              clients: status.clients,
              free: status.freeClients,
            })}
          </p>
        ) : (
          <p className="text-gray-600 mb-6">{t("data:payment.required")}</p>
        )}
        <button
          onClick={handleCheckout}
          disabled={loading}
          className="w-full bg-nutrition-green hover:bg-nutrition-green/90 text-white font-medium py-3 px-4 rounded-lg transition-colors disabled:opacity-50"
        >
          {loading ? t("data:payment.loading") : t("data:payment.activate")}
        </button>
        <SubscriptionTerms />

        {/* This screen gates the whole dashboard, so the settings are out of reach:
            it has to carry the account actions (manage the subscription, GDPR data
            rights and sign out), otherwise signing in with the wrong account leaves
            the user stuck here. */}
        <div className="mt-6 pt-6 border-t border-gray-100 flex flex-col items-center gap-3">
          <ManageSubscription />
          <DownloadData />
          <DeleteAccount />
          <SignOut />
        </div>
      </div>
    </div>
  );
};

export default PaymentRequiredPage;
