import { onlineManager, QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

/** Clave de lo que se guarda desde las ventanas de notas, temática, dieta y preajustes */
export const dialogSaveKey = ["dialogSave"] as const;

/**
 * Si alguna está guardando. Sin conexión no cuenta: el guardado, o la recarga de las listas que espera al terminar, se
 * queda en pausa y la ventana no se podría cerrar
 */
export const isDialogSaving = () => onlineManager.isOnline() && queryClient.isMutating({ mutationKey: dialogSaveKey }) > 0;
