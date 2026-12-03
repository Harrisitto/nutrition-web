import { supabase } from "@src/services/supabase/client";
import { useGetAuthSession } from "@src/services/tanstack/auth/get";
import { queryKeys } from "@src/services/tanstack/keys";
import { useQuery } from "@tanstack/react-query";

// free: sin Stripe y con hasta `free_clients` clientes; paid: suscripcion activa;
// blocked: sin Stripe y con mas clientes de los gratis (solo lectura)
export type SubscriptionPlan = "free" | "paid" | "blocked";

export type SubscriptionStatus = {
  plan: SubscriptionPlan;
  clients: number;
  freeClients: number;
};

// Plan del nutricionista (RPC nutri_subscription_status). null si no es nutricionista.
// `has_active_subscription` sigue decidiendo si entra al panel; esto es solo para los mensajes.
export const useFetchSubscriptionStatus = () => {
  const { data } = useGetAuthSession();
  const userId = data?.userId;

  return useQuery({
    queryKey: queryKeys({ userId }).auth.subscriptionStatus,
    queryFn: async (): Promise<SubscriptionStatus | null> => {
      const { data, error } = await supabase.rpc("nutri_subscription_status");
      if (error) throw error;
      const row = data?.[0];
      if (!row) return null;
      return {
        plan: row.plan as SubscriptionPlan,
        clients: row.clients,
        freeClients: row.free_clients,
      };
    },
    enabled: !!userId,
    refetchOnWindowFocus: true,
    staleTime: 1000 * 60,
  });
};
