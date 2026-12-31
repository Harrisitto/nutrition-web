import { useNotification } from "@src/store/slices/notification/hook";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { toSupportedLanguage } from "@src/hooks/helpers/language";
import { supportedLngs } from "@src/services/i18n/config";
import type { SupportedLanguage } from "@src/services/i18n/config";
import type { ViewInsert } from "@src/services/supabase/database";
import { supabase } from "@src/services/supabase/client";
import { fetchExportZip, isTooLargeError } from "@src/services/supabase/exportZip";
import { saveBlobAsFile } from "@src/helpers/files";
import { useAppDispatch } from "@src/store/store";
import { setSelectedUserId } from "@src/store/slices/config/store";
import useAppNavigation from "@src/hooks/navigation";
import { APP_ROUTES } from "@src/hooks/navigation/routes";
import { queryKeys } from "../keys";
import { queryClient } from "../queryClient";
import { useGetAuthInfo, useGetAuthSession } from "./get";


export const useInsertAuthInfo = () => {
  const { addMutationError } = useNotification();
  const { data } = useGetAuthSession()
  const userId = data?.userId;

  const mutation = useMutation({
    // id defaults to auth.uid() in nutri_profile, so only the name is sent
    mutationFn: async ({ name }: Pick<ViewInsert<"nutri_profile">, "name">) => {
      if (!userId) throw new Error('No authenticated user found')
      // upsert doesn't work on a view with INSTEAD OF triggers: insert or update depending on the row
      const { data: existing, error: existingError } = await supabase
        .from("nutri_profile")
        .select("id")
        .maybeSingle()
      if (existingError) throw existingError

      const { data, error } = existing
        ? await supabase
            .from("nutri_profile")
            .update({ name })
            .eq("id", existing.id)
            .select()
            .single()
        : await supabase
            .from("nutri_profile")
            .insert({ name })
            .select()
            .single()
      if (error) throw error
      return data
    },
    onError: () => {
      addMutationError();
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys().auth.profile, () => data)
    },
  })
  return mutation
}

const isSupportedLanguage = (lang: string | null): lang is SupportedLanguage =>
  supportedLngs.includes(lang as SupportedLanguage);

// Idiomas que admite user_settings.language en la base (check de la tabla)
const DB_LANGUAGES: readonly string[] = ["es", "en", "pt", "fr", "de"];

/**
 * El idioma es uno solo por cuenta (user_settings.language, compartido con la app) y se lee y escribe por
 * nutri_profile.language_code. Al entrar la web adopta el idioma guardado, sin escribir nada: así el
 * idioma que detecta el navegador no pisa el de la app. Si el guardado no lo soporta la web (pt, fr, de)
 * se queda como está.
 */
export const useAdoptProfileLanguage = () => {
  const { i18n } = useTranslation();
  const { data: profile } = useGetAuthInfo();
  // Una sola vez por sesión: un cambio manual posterior no se vuelve a pisar
  const adopted = useRef(false);

  useEffect(() => {
    if (!profile || adopted.current) return;
    adopted.current = true;
    const saved = profile.language_code;
    if (isSupportedLanguage(saved) && saved !== toSupportedLanguage(i18n.language)) {
      i18n.changeLanguage(saved);
    }
  }, [profile, i18n]);
};

/**
 * Guarda en la base el idioma que elige el nutricionista en la web. Si la base no admite ese idioma, o
 * no hay perfil, no se escribe nada (la web cambia igualmente).
 */
export const useSaveProfileLanguage = () => {
  const { data: profile } = useGetAuthInfo();
  const { addMutationError } = useNotification();

  const { mutate } = useMutation({
    mutationFn: async ({ id, language_code }: { id: string; language_code: string }) => {
      const { data, error } = await supabase
        .from("nutri_profile")
        .update({ language_code })
        .eq("id", id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onError: () => {
      addMutationError();
    },
    onSuccess: (data) => {
      // El perfil nuevo cambia la key de los tipos de receta (useFetchRecipeTypes) y se vuelven a pedir
      queryClient.setQueryData(queryKeys().auth.profile, () => data)
    },
  })

  return (language_code: string) => {
    if (!profile || !DB_LANGUAGES.includes(language_code) || profile.language_code === language_code) return;
    mutate({ id: profile.id, language_code });
  };
};

/**
 * Guarda la zona horaria del navegador (nombre IANA) en user_settings.time_zone, compartida con la app, si
 * no es la que hay. Una vez por carga del dashboard; si falla no se avisa: se reintenta en la siguiente.
 */
export const useSyncTimeZone = () => {
  const { data: profile } = useGetAuthInfo();
  const synced = useRef(false);

  const { mutate } = useMutation({
    mutationFn: async ({ id, time_zone }: { id: string; time_zone: string }) => {
      const { data, error } = await supabase
        .from("nutri_profile")
        .update({ time_zone })
        .eq("id", id)
        .select()
        .single()
      if (error) throw error
      return data
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKeys().auth.profile, () => data)
    },
  })

  useEffect(() => {
    if (!profile || synced.current) return;
    synced.current = true;
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    if (profile.time_zone !== timeZone) mutate({ id: profile.id, time_zone: timeZone });
  }, [profile, mutate]);
};

export const useVerifyAuth = ({
  email,
}: { email: string }) => {
  const { addMutationError } = useNotification();

  const mutation = useMutation({
    mutationKey: queryKeys().auth.session,
    mutationFn: async ({ token }: { token: string }) => {
      const { data, error } = await supabase.auth.verifyOtp({
        email,
        token,
        type: 'email',
      })
      if (error) throw error
      return data
    },
    onSuccess: (data) => {
      // The auth listener also publishes this, but seeding it synchronously
      // means anything reading the session right after `mutate` resolves (the
      // sign-up page refetches the profile there) already sees the new user.
      queryClient.setQueryData(queryKeys().auth.session, {
        session: data.session,
        user: data.user,
        userId: data.session?.user?.id,
      })
      queryClient.invalidateQueries({ queryKey: queryKeys().auth.profileBase })
      queryClient.invalidateQueries({ queryKey: queryKeys().auth.subscriptionBase })
    },
    onError: () => {
      addMutationError();
    },
  })
  return mutation
}

export const useSignOut = () => {
  const { addMutationError } = useNotification();
  const dispatch = useAppDispatch();

  const mutation = useMutation({
    mutationKey: queryKeys().auth.session,
    mutationFn: async () => {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
    },
    onError: () => {
      addMutationError();
    },
    onSuccess: () => {
      queryClient.setQueryData(queryKeys().auth.session, {
        session: null,
        user: null,
        userId: undefined,
      })
      queryClient.setQueryData(queryKeys().auth.profile, null)
      // Subscription state is keyed by user id, so it survives a sign out and
      // would be handed to whoever signs in next on this browser.
      queryClient.removeQueries({ queryKey: queryKeys().auth.subscriptionBase })
      // The selected client belongs to the account that just left
      dispatch(setSelectedUserId(null))
    },
  })
  return mutation
}

/**
 * Data processing agreement (GDPR art. 28): accepts the given version with the RPC and replaces the cached
 * auth profile with the returned nutri_profile row (processing_agreement_pending goes to false).
 * The RPC is a pending migration in ../supabase.
 */
export const useAcceptProcessingAgreement = () => {
  const { addMutationError } = useNotification();

  return useMutation({
    mutationFn: async (version: number) => {
      const { data, error } = await supabase.rpc("nutri_profile_accept_processing_agreement", {
        p_version: version,
      })
      if (error) throw error
      return data
    },
    onSuccess: (profile) => {
      queryClient.setQueryData(queryKeys().auth.profile, profile)
    },
    onError: (error) => {
      addMutationError(error);
    },
  })
}

const todayIso = () => new Date().toISOString().slice(0, 10)

/**
 * Right of access and portability (GDPR arts. 15 and 20): downloads the user's own data and files in a zip
 * built by the `export-zipped-data` function. The data of the nutritionist's clients is downloaded separately (useExportClient).
 */
export const useExportData = () => {
  const { add, addMutationError } = useNotification();

  return useMutation({
    mutationFn: async () => {
      // A `no_incluidos.json` in the zip is not reported: some listed paths may legitimately not exist
      const { blob } = await fetchExportZip({})
      saveBlobAsFile(blob, `ezfood-datos-${todayIso()}.zip`)
    },
    onError: (error) => {
      if (isTooLargeError(error)) {
        add({ type: "error", message: "data:clientExport.tooLargeOwn", duration: 10000 });
      } else {
        addMutationError(error);
      }
    },
  })
}

/**
 * Right to erasure (GDPR art. 17): the `delete-account` function removes the account on the server. The
 * user no longer exists there, so the local session is closed with scope "local" (a global sign out would
 * ask the server to revoke a session of a user that is gone) and the app goes back to the home page.
 */
export const useDeleteAccount = () => {
  const dispatch = useAppDispatch();
  const { navigateTo } = useAppNavigation();

  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase.functions.invoke("delete-account", { body: {} })
      if (error) throw error
    },
    onSuccess: async () => {
      // The auth listener (services/tanstack/auth/get.ts) removes the cached queries on SIGNED_OUT
      await supabase.auth.signOut({ scope: "local" })
      queryClient.setQueryData(queryKeys().auth.session, {
        session: null,
        user: null,
        userId: undefined,
      })
      queryClient.setQueryData(queryKeys().auth.profile, null)
      dispatch(setSelectedUserId(null))
      navigateTo(APP_ROUTES.HOME)
    },
    // The page shows its own "not deleted, you can retry" message from the mutation state
  })
}
