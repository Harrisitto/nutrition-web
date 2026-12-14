import { useNotification } from "@src/store/slices/notification/hook";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { toSupportedLanguage } from "@src/hooks/helpers/language";
import { supportedLngs } from "@src/services/i18n/config";
import type { SupportedLanguage } from "@src/services/i18n/config";
import type { ViewInsert } from "@src/services/supabase/database";
import { supabase } from "@src/services/supabase/client";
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
    },
  })
  return mutation
}
