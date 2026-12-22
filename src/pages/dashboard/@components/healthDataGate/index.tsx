import { useEffect, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { AnimationLoading } from "@src/components/global/Animations";
import { cardStyle, primaryButtonStyle } from "@src/components/styles";
import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES } from "@src/hooks/navigation/routes";
import { useFetchSingleUser } from "@src/services/tanstack/user/profile";

// Si el cliente seleccionado ha retirado su consentimiento de datos de salud, en lugar de la pagina se muestra un
// aviso con sus datos de contacto. En cualquier otro caso (false, undefined porque la columna aun no existe, error)
// se renderizan los hijos
export const HealthDataGate = ({ children }: { children: ReactNode }) => {
  const { t } = useTranslation();
  const { navigateTo } = useAppNavigation();
  const clientQ = useFetchSingleUser();
  const { refetch, isStale, isFetching, isEnabled } = clientQ;

  // El consentimiento puede retirarse mientras el nutricionista tiene la ficha en cache: al montar (o al cambiar
  // de cliente, porque la puerta se remonta con key) se refresca si esta obsoleta
  useEffect(() => {
    if (isEnabled && isStale && !isFetching) void refetch();
    // Solo al montar: el resto de cambios ya los gestiona la propia query
  }, []);

  // Sin cliente seleccionado la query esta desactivada (pending pero sin pedir nada): no hay nada que esperar
  if (!isEnabled) return <>{children}</>;
  // Los hijos no se montan hasta saberlo: llamarian a RPCs del cliente que fallarian con 42501
  if (clientQ.isPending) {
    return (
      <div className="flex w-full justify-center py-16">
        <AnimationLoading size={80} />
      </div>
    );
  }

  const client = clientQ.data;
  if (client?.is_health_data_hidden !== true) return <>{children}</>;

  return (
    <section className={`${cardStyle} mx-auto max-w-2xl space-y-4 p-6`} aria-labelledby="health-data-gate-heading">
      <h1 id="health-data-gate-heading" className="text-2xl font-bold text-text-title">
        {t("data:healthDataGate.heading", { name: client.name })}
      </h1>
      <p className="text-sm leading-relaxed text-text-muted">
        {t("data:healthDataGate.body", { name: client.name })}
      </p>
      {(client.email || client.phone) && (
        <div>
          <h2 className="text-sm font-semibold text-text-title">{t("data:healthDataGate.contact")}</h2>
          <dl className="mt-1 space-y-1 text-sm text-text-muted">
            {client.email && (
              <div className="flex gap-2">
                <dt className="font-medium">{t("data:healthDataGate.email")}</dt>
                <dd>{client.email}</dd>
              </div>
            )}
            {client.phone && (
              <div className="flex gap-2">
                <dt className="font-medium">{t("data:healthDataGate.phone")}</dt>
                <dd>{client.phone}</dd>
              </div>
            )}
          </dl>
        </div>
      )}
      <button type="button" onClick={() => navigateTo(APP_ROUTES.INVITE_CLIENT)} className={primaryButtonStyle}>
        {t("data:healthDataGate.manage")}
      </button>
    </section>
  );
};

export default HealthDataGate;
