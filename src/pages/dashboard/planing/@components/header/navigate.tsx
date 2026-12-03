import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES, type AppRoute } from "@src/hooks/navigation/routes";
import { ActivityIcon, BookOpen, Calendar, ForkKnifeCrossedIcon, SaladIcon } from "lucide-react";
import { useFetchClientDietRows } from "@src/services/tanstack/user/diet";
import { isPendingRequest } from "@src/services/tanstack/data/diets";
import { useTranslation } from "react-i18next";

type NavigateButtonProps = {
  route: AppRoute;
  labelKey: string;
  icon: React.ReactNode;
  // Numero en la esquina (p.ej. peticiones pendientes); 0 o sin valor = nada
  badge?: number;
};

const NavigateButton = ({ route, labelKey, icon, badge }: NavigateButtonProps) => {
  const { navigateTo } = useAppNavigation();
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={() => navigateTo(route)}
      className="group relative flex flex-1 items-center justify-center gap-2 rounded-lg border border-nutrition-green/25 bg-white px-3 py-2 text-sm font-medium text-nutrition-green transition-all duration-200 hover:-translate-y-0.5 hover:border-nutrition-green/45 hover:bg-white-green/70 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-nutrition-green/50 active:translate-y-0"
    >
      <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-nutrition-green/12 text-nutrition-green transition-colors duration-200 group-hover:bg-nutrition-green/20">
        {icon}
      </span>
      <span>{t(labelKey)}</span>
      {!!badge && (
        <span className="absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-xs font-bold text-white shadow">
          {badge}
        </span>
      )}
    </button>
  );
};

export const NavigateUserPreset = () => (
  <NavigateButton
    route={APP_ROUTES.FORM_PRESET}
    labelKey="data:dashboardTable.navigation.presets"
    icon={<ForkKnifeCrossedIcon className="h-3.5 w-3.5" />}
  />
);

export const NavigateMeasures = () => (
  <NavigateButton
    route={APP_ROUTES.FORM_MEASURE}
    labelKey="data:dashboardTable.navigation.measures"
    icon={<ActivityIcon className="h-3.5 w-3.5" />}
  />
);

export const NavigateAppointments = () => (
  <NavigateButton
    route={APP_ROUTES.APPOINTMENTS}
    labelKey="data:dashboardTable.navigation.appointments"
    icon={<Calendar className="h-3.5 w-3.5" />}
  />
);

export const NavigateClientRecipes = () => (
  <NavigateButton
    route={APP_ROUTES.FORM_CLIENT_RECIPES}
    labelKey="data:dashboardTable.navigation.recipes"
    icon={<BookOpen className="h-3.5 w-3.5" />}
  />
);

// Dieta del cliente; el numero son las recetas que ha pedido desde la app y faltan por aprobar
export const NavigateClientDiet = () => {
  const pending = useFetchClientDietRows().data?.filter(isPendingRequest).length ?? 0;

  return (
    <NavigateButton
      route={APP_ROUTES.FORM_CLIENT_DIET}
      labelKey="data:dashboardTable.navigation.diet"
      icon={<SaladIcon className="h-3.5 w-3.5" />}
      badge={pending}
    />
  );
};
