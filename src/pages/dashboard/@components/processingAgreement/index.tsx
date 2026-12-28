import { useTranslation } from "react-i18next";
import useForm from "@src/hooks/form";
import useField from "@src/hooks/form/useField";
import { CheckboxInput } from "@src/hooks/form/input/inputs/checkbox";
import { defineField } from "@src/hooks/form/types";
import { useFetchTxt } from "@src/hooks/helpers/text";
import { useLanguageCode } from "@src/hooks/helpers/language";
import { useAcceptProcessingAgreement } from "@src/services/tanstack/auth/mutate";
import {
  DeleteAccount,
  DownloadData,
  SignOut,
} from "@src/pages/configuration/authManagement/components/buttons";
import { PROCESSING_AGREEMENT_VERSION } from "./agreement";

const config = [
  defineField({
    id: "accepted",
    type: "checkbox",
    currentValue: false,
    inputProps: { label: "data:processingAgreement.accept" },
  }),
];

/**
 * Screen shown to a nutritionist who has not accepted the current data processing agreement (GDPR art. 28).
 * Only rendered by the dashboard when PROCESSING_AGREEMENT_VERSION is set (see agreement.ts).
 */
const ScreenProcessingAgreement = () => {
  const { t } = useTranslation();
  const language = useLanguageCode();
  const text = useFetchTxt({
    relativePath: `processingAgreement/${language === "es" ? "langEs" : "langEn"}`,
  });
  const { form } = useForm({ config });
  const accepted = useField(form, "accepted");
  const accept = useAcceptProcessingAgreement();
  const prefix = "data:processingAgreement";
  const hasText = text.trim().length > 0;
  const version = PROCESSING_AGREEMENT_VERSION;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-2xl rounded-xl border border-gray-100 bg-white p-6 shadow-lg">
        <h1 className="mb-2 text-2xl font-bold text-text-title">{t(`${prefix}.title`)}</h1>
        <p className="mb-4 text-sm text-text-body">{t(`${prefix}.intro`)}</p>

        <div
          role="region"
          aria-label={t(`${prefix}.region`)}
          tabIndex={0}
          className="max-h-[50vh] overflow-y-auto whitespace-pre-wrap break-words rounded border border-slate-200 bg-gray-50 p-4 text-sm text-text-body focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          {hasText ? text : t(`${prefix}.loading`)}
        </div>

        <div className="mt-4 font-medium">
          <CheckboxInput value={accepted.value} onChange={accepted.onChange} inputProps={accepted.inputProps} />
        </div>

        <button
          type="button"
          onClick={() => version !== null && accept.mutate(version)}
          disabled={!accepted.value || !hasText || version === null || accept.isPending}
          className="mt-4 w-full rounded-lg bg-nutrition-green px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {accept.isPending ? t(`${prefix}.accepting`) : t(`${prefix}.continue`)}
        </button>

        <div className="mt-6 border-t border-gray-100 pt-4">
          <p className="mb-3 text-sm text-text-muted">{t(`${prefix}.leave`)}</p>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <DownloadData />
            <DeleteAccount />
            <SignOut />
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScreenProcessingAgreement;
