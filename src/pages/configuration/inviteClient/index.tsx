import {
  INVITATION_MESSAGE_MAX_LENGTH,
  INVITATION_MESSAGE_MIN_LENGTH,
  useFetchInvitedClients,
  useMutateUserInvitations,
} from "@src/services/tanstack/user/invitations";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { ConfigurationPages } from "@src/pages/configuration/@components/title";
import {
  useFetchNutritionistUsers,
  useRemoveClient,
} from "@src/services/tanstack/user/profile";
import { useNotification } from "@src/store/slices/notification/hook";
import useForm from "@src/hooks/form";
import useField from "@src/hooks/form/useField";
import { defineField, type FormValues } from "@src/hooks/form/types";
import { useFetchSubscriptionStatus } from "@src/pages/dashboard/@queries/subscriptionStatus";
import { SubscriptionTerms } from "@src/pages/dashboard/@components/paymentScreen/subscriptionTerms";
import { DownloadClientData } from "@src/pages/dashboard/@components/downloadClientData";
import { useRedirectToCheckout } from "@src/pages/dashboard/@components/paymentScreen/@queries/redirectCheckout";

const inviteConfig = [
  defineField({ id: "code", type: "text", currentValue: "", inputProps: {} }),
  defineField({ id: "message", type: "textarea", currentValue: "", inputProps: {} }),
];

// Aquí y no en `validation` del campo: no se avisa mientras se escribe, solo desde que se intenta enviar
const validateInvite = (_: unknown, { message }: FormValues<typeof inviteConfig>) => {
  const { length } = message.trim();
  return length < INVITATION_MESSAGE_MIN_LENGTH || length > INVITATION_MESSAGE_MAX_LENGTH
    ? [{ id: "message" as const, errorMsg: "data:configuration.sections.invitations.messageLength" }]
    : [];
};

const InviteClient = () => {
  const { form } = useForm({ config: inviteConfig, customValidation: validateInvite });
  const code = useField(form, "code");
  const message = useField(form, "message");
  const { t } = useTranslation();
  const { addFormSubmitSucess } = useNotification();
  const inviteMutation = useMutateUserInvitations();

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.validateForm()) return;
    const values = form.getState();
    inviteMutation.mutate(
      { code: values.code.trim(), message: values.message.trim() },
      {
        onSuccess: () => {
          form.reset();
          addFormSubmitSucess();
        },
      },
    );
  };

  return (
    <ConfigurationPages
      title={t("data:configuration.sections.invitations.title")}
      description={t("data:configuration.sections.invitations.description")}
    >
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-nutrition-green/20 bg-gradient-to-br from-white to-white-green/70 p-5 shadow-md"
      >
        <label className="text-sm font-medium text-dark-green">
          {t("data:configuration.sections.invitations.invitationCode")}
          <input
            type="text"
            value={code.value}
            onChange={(e) => code.onChange(e.target.value)}
            placeholder={t(
              "data:configuration.sections.invitations.codePlaceholder",
            )}
            className="mt-2 w-full rounded-lg border border-nutrition-green/20 bg-white px-3 py-2 text-sm text-dark-green outline-none transition-all placeholder:text-text-muted/80 focus:border-nutrition-green/50 focus:ring-2 focus:ring-light-green/40"
          />
        </label>
        <label className="mt-4 block text-sm font-medium text-dark-green">
          {t("data:configuration.sections.invitations.writeMessage")}
          <textarea
            value={message.value}
            onChange={(e) => message.onChange(e.target.value)}
            maxLength={INVITATION_MESSAGE_MAX_LENGTH}
            placeholder={t(
              "data:configuration.sections.invitations.messagePlaceholder",
            )}
            className="mt-2 min-h-24 w-full rounded-lg border border-nutrition-green/20 bg-white px-3 py-2 text-sm text-dark-green outline-none transition-all placeholder:text-text-muted/80 focus:border-nutrition-green/50 focus:ring-2 focus:ring-light-green/40"
          />
        </label>
        {message.errorMsg && (
          <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {t(message.errorMsg, {
              min: INVITATION_MESSAGE_MIN_LENGTH,
              max: INVITATION_MESSAGE_MAX_LENGTH,
            })}
          </p>
        )}
        <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          {t("data:configuration.sections.invitations.responsibilityNotice")}
        </p>
        <button
          type="submit"
          className="mt-3 inline-flex items-center justify-center rounded-lg bg-nutrition-green px-4 py-2 text-sm font-semibold text-white-green transition-colors hover:bg-dark-green disabled:cursor-not-allowed disabled:opacity-60"
          disabled={inviteMutation.isPending || !code.value.trim() || !message.value.trim()}
        >
          {t("data:configuration.sections.invitations.sendInvitation")}
        </button>
      </form>
    </ConfigurationPages>
  );
};

const Invited = ({
  message,
  createdAt,
  expiresAt,
}: {
  message: string;
  createdAt: string;
  expiresAt: string;
}) => {
  const { t, i18n } = useTranslation();
  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString(i18n.language);

  return (
    <li className="rounded-xl border border-nutrition-green/20 bg-white-green/60 p-4 shadow-sm transition-colors hover:border-nutrition-green/35">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
        <span>
          {t("data:configuration.sections.invitations.sentAt", {
            date: formatDate(createdAt),
          })}
        </span>
        <span className="rounded-full border border-nutrition-green/25 bg-white px-3 py-1 font-semibold text-dark-green">
          {t("data:configuration.sections.invitations.expiresAt", {
            date: formatDate(expiresAt),
          })}
        </span>
      </div>
      <p className="whitespace-pre-wrap break-words text-sm text-dark-green/90">
        {t("data:configuration.sections.invitations.message", { message })}
      </p>
    </li>
  );
};

const InvitedClients = () => {
  const { t } = useTranslation();
  const query = useFetchInvitedClients();

  return (
    <ConfigurationPages
      title={t("data:configuration.sections.invitations.invitedTitle")}
      description={t("data:configuration.sections.invitations.description")}
    >
      <section className="rounded-2xl border border-nutrition-green/20 bg-gradient-to-br from-white to-white-green/70 p-5 shadow-md">
        {query.isLoading && (
          <p className="text-sm text-text-muted">
            {t("data:configuration.sections.invitations.loading")}
          </p>
        )}
        {query.isError && (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {t("data:configuration.sections.invitations.error")}
          </p>
        )}
        {query.data && query.data.length === 0 && (
          <p className="rounded-lg border border-nutrition-green/15 bg-white-green/40 px-3 py-3 text-sm text-text-muted">
            {t("data:configuration.sections.invitations.noInvitations")}
          </p>
        )}
        {query.data && query.data.length > 0 && (
          <ul className="space-y-3">
            {query.data.map((invitation) => (
              <Invited
                key={invitation.client_id}
                message={invitation.message}
                createdAt={invitation.created_at}
                expiresAt={invitation.expires_at}
              />
            ))}
          </ul>
        )}
      </section>
    </ConfigurationPages>
  );
};

const ManageClients = () => {
  const { t } = useTranslation();
  const clients = useFetchNutritionistUsers();
  const remove = useRemoveClient();

  return (
    <ConfigurationPages
      title={t("data:configuration.sections.invitations.manageClientsTitle")}
      description={t(
        "data:configuration.sections.invitations.manageClientsDescription",
      )}
    >
      {clients.data?.map((client) => (
        <div
          key={client.id}
          className="rounded-xl border border-nutrition-green/20 bg-white-green/60 p-4 shadow-sm transition-colors hover:border-nutrition-green/35"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-muted">
              {t("data:configuration.sections.invitations.client")}
            </p>
            <span className="rounded-full border border-nutrition-green/25 bg-white px-3 py-1 text-xs font-semibold text-dark-green">
              {client.name}
            </span>
          </div>
          <div className="mt-3">
            <DownloadClientData clientId={client.id} name={client.name} />
          </div>
          <button
            className="mt-3 inline-flex items-center justify-center rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
            onClick={() => {
              // The nutritionist loses access to the client's health data: never on a single click
              if (
                window.confirm(
                  t(
                    "data:configuration.sections.invitations.removeClientConfirm",
                    { name: client.name },
                  ),
                )
              ) {
                remove.mutate(client.id);
              }
            }}
            disabled={remove.isPending}
          >
            {t("data:configuration.sections.invitations.removeClient")}
          </button>
        </div>
      ))}
    </ConfigurationPages>
  );
};

// Plan gratis: cuantos clientes lleva y, al llegar al limite, el aviso y el boton de suscribirse
const FreePlanBanner = () => {
  const { t } = useTranslation();
  const { data: status } = useFetchSubscriptionStatus();
  const { loading, handleCheckout } = useRedirectToCheckout();

  if (status?.plan !== "free") return null;
  const full = status.clients >= status.freeClients;

  return (
    <div
      className={`md:col-span-2 rounded-2xl border p-4 text-sm ${
        full
          ? "border-amber-300 bg-amber-50 text-amber-900"
          : "border-nutrition-green/20 bg-white-green/60 text-dark-green"
      }`}
    >
      <p className="font-semibold">
        {t("data:configuration.sections.invitations.freePlan", {
          clients: status.clients,
          free: status.freeClients,
        })}
      </p>
      {full && (
        <>
          <p className="mt-1">
            {t("data:configuration.sections.invitations.freePlanFull")}
          </p>
          <button
            type="button"
            onClick={handleCheckout}
            disabled={loading}
            className="mt-3 inline-flex items-center justify-center rounded-lg bg-nutrition-green px-4 py-2 text-sm font-semibold text-white-green transition-colors hover:bg-dark-green disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? t("data:configuration.sections.invitations.loadingCheckout")
              : t("data:configuration.sections.invitations.activateSubscription")}
          </button>
          <SubscriptionTerms />
        </>
      )}
    </div>
  );
};

const PageInviteClient = () => {
  return (
    <div className="grid grid-cols-1 gap-4 p-4 md:grid-cols-2">
      <FreePlanBanner />
      <InviteClient />
      <InvitedClients />
      <ManageClients />
    </div>
  );
};

export default PageInviteClient;
