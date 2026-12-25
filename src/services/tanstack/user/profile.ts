import { useMutation, useQuery } from '@tanstack/react-query'
import { useNotification, useNotificationErrorQuery } from '@src/store/slices/notification/hook'
import { supabase } from '@src/services/supabase/client'
import type { ViewRow } from '@src/services/supabase/database'
import { queryKeys } from '../keys'
import { queryClient } from '../queryClient'
import { useGetAuthSession } from '../auth/get'
import { invalidateMacros } from './macros'
import { useAppDispatch, useAppSelector } from '@src/store/store'
import { setSelectedUserId } from '@src/store/slices/config/store'
import { useCallback } from 'react'

type UserWithInfo = ViewRow<'nutri_clients'>

const selectUser = () => {
  // The `*` also brings `is_health_data_hidden` (the client withdrew their health-data consent: see
  // dashboard/@components/healthDataGate). Do NOT name that column here or in any filter: it does not
  // exist until the migration in ../supabase is applied, and naming it would make the whole query fail
  // Last day of the client's planning that has meals: every meal hangs from its day
  // (user_planning_meals -> user_planning_days), and !inner leaves out days without meals
  return `*,
    user_planning_days(
      date,
      user_planning_meals!inner(meal_id)
    )
  ` as const;
}

// The client list only needs the name, the id and the last planned day (sidebar, titles, diet and
// invitations screens): the rest of the health and contact data is fetched per client by useFetchSingleUser
const selectUserList = () => {
  return `id, name,
    user_planning_days(
      date,
      user_planning_meals!inner(meal_id)
    )
  ` as const;
}

export const useFetchSingleUser = ({
    userId
}: {
    userId?: string
} = {}) => {
    const selectedUser = useAppSelector((state) => state.config.selectedUserId);
    const effectiveUserId = userId ?? selectedUser ?? "";
    return useQuery({
        queryKey: queryKeys({
            userId: effectiveUserId,
        }).user.single,
        queryFn: async () => {
            const { data, error } = await supabase
              .from('nutri_clients')
              .select(selectUser())
              .eq('id', effectiveUserId)
              .maybeSingle();
          if (error) throw error
            return data
        },
        enabled: !!effectiveUserId,
    })
}

export const useFetchNutritionistUsers = () => {
  const { data: authData } = useGetAuthSession()
  const userId = authData?.userId
  const err = useNotificationErrorQuery()

    return useQuery({
        queryKey: queryKeys({
            userId: userId ?? '',
        }).user.fromNutritionist,
        queryFn: async () => {
            try {
                if (!userId) throw new Error("User ID is required to fetch nutritionist users");
                const { data, error } = await supabase
                    // nutri_clients already returns only this nutritionist's accepted clients
                    .from('nutri_clients')
                    .select(selectUserList())
                    .order('date', { referencedTable: 'user_planning_days', ascending: false })
                    .limit(1, { referencedTable: 'user_planning_days' })
                if (error) throw error
                // Clients whose planning runs out first (or who have none) go on top.
                // Dates are YYYY-MM-DD, so comparing them as strings sorts them by date.
                const lastMealDate = (user: (typeof data)[number]) =>
                    user.user_planning_days[0]?.date ?? ""
                return data.sort((a, b) =>
                    lastMealDate(a).localeCompare(lastMealDate(b)) || a.name.localeCompare(b.name))
            } catch (error) {
                err()
                throw error

            }
        },
        placeholderData: [],
    })
}

// The client list is sorted by each client's last planned meal, so it has to be
// refetched whenever meals are added or removed for the order to stay current
export const useRefreshClientOrder = () => {
  const { data: authData } = useGetAuthSession()
  const nutritionistId = authData?.userId

  return useCallback(() => {
    if (!nutritionistId) return
    return queryClient.invalidateQueries({
      queryKey: queryKeys({ userId: nutritionistId }).user.fromNutritionist,
    })
  }, [nutritionistId])
}

export const useUpdateClientGoal = () => {
  const clientId = useAppSelector((state) => state.config.selectedUserId);
  const { data: authData } = useGetAuthSession()
  const nutritionistId = authData?.userId
  const { addMutationError } = useNotification();

  return useMutation({
    mutationFn: async (goal: string) => {
      if (!clientId) throw new Error('No authenticated user found')
      const { data, error } = await supabase
        // 55000 when the nutritionist has no active subscription (read-only)
        .from('nutri_clients')
        .update({
            goal,
         })
        .eq('id', clientId)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: async (data) => {
        await queryClient.invalidateQueries({
            queryKey: queryKeys({
                userId: clientId,
            }).user.single,
        })

        if (!nutritionistId) return

        queryClient.setQueryData<UserWithInfo[]>(
            queryKeys({
                userId: nutritionistId,
            }).user.fromNutritionist,
            (oldData = []) => {
                return oldData.map(user => {
                    if (user.id === clientId) {
                        user.goal = data.goal
                        return user;
                    }
                    return user;
                }
                )
            }
        )
    },
    onError: addMutationError,
  })
}

// Fecha de nacimiento y sexo: los rellena el cliente en la app y el nutricionista los puede corregir
export const useUpdateClientBasics = () => {
  const clientId = useAppSelector((state) => state.config.selectedUserId);
  const { addMutationError } = useNotification();

  return useMutation({
    mutationFn: async (
      values: { birth_date: string } | { gender: "male" | "female" },
    ) => {
      if (!clientId) throw new Error('No authenticated user found')
      const { error } = await supabase
        // 55000 when the nutritionist has no active subscription (read-only)
        .from('nutri_clients')
        .update(values)
        .eq('id', clientId)
        .select('id')
        .single()
      if (error) throw error
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: queryKeys({ userId: clientId }).user.single,
      })
      // El BMR de la planificacion tambien sale de estos datos
      invalidateMacros(clientId)
      queryClient.invalidateQueries({
        queryKey: queryKeys({ userId: clientId }).user.measuresBase,
      })
    },
    onError: addMutationError,
  })
}

export const useRemoveClient = () => {
  const selectedUserId = useAppSelector((state) => state.config.selectedUserId);
  const dispatch = useAppDispatch()
  const { data: authData } = useGetAuthSession()
  const nutritionistId = authData?.userId
  const { addMutationError } = useNotification();

  return useMutation({
    mutationKey: queryKeys({
        userId: nutritionistId ?? '',
    }).user.fromNutritionist,
    mutationFn: async (clientId: string) => {
      if (!nutritionistId) throw new Error('No authenticated user found')
      // P0002 'Client not found' when the client isn't linked to this nutritionist
      const { data, error } = await supabase.rpc('remove_client', { p_user_id: clientId })
      if (error) throw error
      return data
    },
    onSuccess: async (_data, clientId) => {
        // The removed client can no longer be the active one in the dashboard
        if (selectedUserId === clientId) dispatch(setSelectedUserId(null))

        await queryClient.invalidateQueries({
            queryKey: queryKeys({
                userId: clientId,
            }).user.single,
        })

        // Un cliente menos puede devolverle al plan gratis (has_active_subscription y nutri_subscription_status)
        queryClient.invalidateQueries({ queryKey: queryKeys().auth.subscriptionBase })

        if (!nutritionistId) return

        queryClient.setQueryData<UserWithInfo[]>(
            queryKeys({
                userId: nutritionistId,
            }).user.fromNutritionist,
            (oldData = []) => {
                return oldData.filter(user => user.id !== clientId)
            }
        )
    },
    onError: () => {
      addMutationError();
    },
  })
}
