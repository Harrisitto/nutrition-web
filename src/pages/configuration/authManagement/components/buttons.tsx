import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  useDeleteAccount,
  useExportData,
  useSignOut,
} from "@src/services/tanstack/auth/mutate";
import { useGetAuthSession } from "@src/services/tanstack/auth/get";
import { useNotification } from "@src/store/slices/notification/hook";
import { supabase } from "@src/services/supabase/client";
import { legalOwner } from "@src/pages/legalNotice/owner";
import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES } from "@src/hooks/navigation/routes";

export const SignOut = () => {

  const { t } = useTranslation();
  const { mutate } = useSignOut();
  const { navigateTo } = useAppNavigation()
    return (
        <button
        className="bg-red-500 hover:bg-red-700 text-white font-bold py-2 px-4 rounded"
        onClick={() => {
          mutate(undefined, {
            onSuccess: () => {
              navigateTo(APP_ROUTES.HOME);
            }
          });
        }}
        >
            {t("auth:management.signOut")}
        </button>
    );
}

const secondaryButtonClass =
  "disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 hover:text-slate-900 hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 active:bg-slate-100 transition-all duration-150 shadow-sm w-full sm:w-auto cursor-pointer";

async function redirectToCustomerPortal() {
  const { data, error } = await supabase.functions.invoke(
    "create-stripe-portal",
    {
      body: { returnUrl: window.location.href }, // Vuelve a la página actual al salir de Stripe
    },
  );

  if (error) throw error;
  // The function answers 404 when the user has no Stripe customer yet, which
  // surfaces here as a missing url rather than an error.
  if (!data?.url) throw new Error("Stripe portal returned no url");

  // Redirigir al usuario directamente a Stripe
  window.location.href = data.url;
}

/** Opens Stripe's customer portal (also used by the payment screen, which blocks the settings) */
export const ManageSubscription = () => {
  const { t } = useTranslation();
  const { addMutationError } = useNotification();
  const [isOpeningPortal, setIsOpeningPortal] = useState(false);

  const handleOpenPortal = useCallback(async () => {
    setIsOpeningPortal(true);
    try {
      await redirectToCustomerPortal();
    } catch (err) {
      console.error("Error al abrir el portal de Stripe:", err);
      addMutationError();
      setIsOpeningPortal(false);
    }
  }, [addMutationError]);

  return (
    <button
      type="button"
      onClick={handleOpenPortal}
      disabled={isOpeningPortal}
      className={secondaryButtonClass}
    >
      {t("data:configuration.sections.authManagement.manageSubscription")}
    </button>
  );
};

/** GDPR arts. 15 and 20: downloads the user's own data as JSON */
export const DownloadData = () => {
  const { t } = useTranslation();
  const { mutate, isPending } = useExportData();

  return (
    <button
      type="button"
      onClick={() => mutate()}
      disabled={isPending}
      className={secondaryButtonClass}
    >
      {isPending
        ? t("data:configuration.sections.authManagement.dataRights.downloading")
        : t("data:configuration.sections.authManagement.dataRights.download")}
    </button>
  );
};

/**
 * GDPR art. 17: deletes the account. Nothing is requested until the user has typed their own email in
 * the confirmation dialog.
 */
export const DeleteAccount = () => {
  const { t } = useTranslation();
  const { data: session } = useGetAuthSession();
  const { mutate, isPending, isError, reset } = useDeleteAccount();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [typedEmail, setTypedEmail] = useState("");

  const email = session?.user?.email ?? "";
  const confirmed =
    !!email && typedEmail.trim().toLowerCase() === email.toLowerCase();
  const prefix = "data:configuration.sections.authManagement.dataRights";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const close = () => {
    setOpen(false);
    setTypedEmail("");
    reset();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="disabled:opacity-50 inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-sm font-medium text-red-700 bg-white border border-red-300 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-all duration-150 shadow-sm w-full sm:w-auto cursor-pointer"
      >
        {t(`${prefix}.delete`)}
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="delete-account-title"
        aria-describedby="delete-account-intro"
        // Escape must not close it while the request is running
        onCancel={(e) => {
          e.preventDefault();
          if (!isPending) close();
        }}
        className="m-auto w-[min(92vw,32rem)] rounded-xl p-6 text-left shadow-xl backdrop:bg-black/50"
      >
        <h2
          id="delete-account-title"
          className="text-xl font-bold text-text-title mb-2"
        >
          {t(`${prefix}.dialogTitle`)}
        </h2>
        <p id="delete-account-intro" className="text-sm font-semibold text-red-700">
          {t(`${prefix}.dialogIntro`)}
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-text-body">
          {["subscription", "deleted", "kept", "recipes", "invoices"].map(
            (key) => (
              <li key={key}>{t(`${prefix}.effects.${key}`)}</li>
            ),
          )}
        </ul>
        <p className="mt-3 text-sm text-text-body">{t(`${prefix}.beforeYouGo`)}</p>

        <label className="mt-4 block text-sm font-medium text-text-title">
          {t(`${prefix}.confirmLabel`, { email })}
          <input
            type="email"
            autoComplete="off"
            value={typedEmail}
            onChange={(e) => setTypedEmail(e.target.value)}
            disabled={isPending}
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </label>

        {isError && (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {t(`${prefix}.failed`)}
          </p>
        )}

        <p className="mt-3 text-xs text-text-muted">
          {t(`${prefix}.support`)}{" "}
          <a href={`mailto:${legalOwner.email}`} className="underline">
            {legalOwner.email}
          </a>
        </p>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={close}
            disabled={isPending}
            className={secondaryButtonClass}
          >
            {t(`${prefix}.cancel`)}
          </button>
          <button
            type="button"
            onClick={() => mutate()}
            disabled={!confirmed || isPending}
            className="disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-colors"
          >
            {isPending ? t(`${prefix}.deleting`) : t(`${prefix}.confirm`)}
          </button>
        </div>
      </dialog>
    </>
  );
};
