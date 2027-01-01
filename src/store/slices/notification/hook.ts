import { useAppDispatch, useAppSelector } from "@src/store/store"
import { add, remove, type Notification } from "./store";
import { useCallback } from "react";
import { checkViolationReason, isNoSubscriptionError, isPermissionDeniedError } from "@src/services/supabase/errors";

const useAddNotification = () => {
    const dispatch = useAppDispatch();
    return useCallback((notification: Omit<Notification, "id"> & { id?: string }) => {
        const debounceId = Math.round(Date.now() / 1000);
        // Con botón no se agrupa con otro del mismo segundo: el botón es de lo último. Con id propio, tampoco: cada
        // aviso dice algo distinto
        const id = notification.id ?? (notification.action ? crypto.randomUUID() : `${debounceId}-${notification.type}`);
        const duration = notification.duration || 6000; // Default duration 6 seconds
        dispatch(add({ ...notification, id, duration }));
        const timeOutId = setTimeout(() => {
            dispatch(remove({ id }));
            clearTimeout(timeOutId);
        }, duration);
    }, [dispatch]);

}

export const useNotificationErrorQuery = () => {
    const add = useAddNotification();
    return () => add({
        type: "error",
    });
}


export const useNotification = () => {
    const notification = useAppSelector((state) => state.notification);
    const addNotification = useAddNotification();

    const addFormSubmitSucess = useCallback(() => {
        addNotification({
            type: "success",
            message: "system:messages.success",
        });
    }, [addNotification]);

    const addFormSubmitError = useCallback(() => {
        addNotification({
            type: "error",
            message: "system:messages.error",
        });
    }, [addNotification]);

    const addInvalidForm = useCallback(() => {
        addNotification({
            type: "error",
            message: "system:messages.invalidForm",
        });
    }, [addNotification]);

    const addErrorIcon = useCallback(() => {
        addNotification({
            type: "error",
        });
    }, [addNotification]);

    const addSuccessIcon = useCallback(() => {
        addNotification({
            type: "success",
        });
    }, [addNotification]);

    // Con el error de la mutacion, el de sin suscripcion (55000), el de sin permiso sobre el cliente (42501) y los 23514 con `reason` conocido
    // (receta que no llega al tipo, tipo retirado...) tienen su propio mensaje
    const addMutationError = useCallback((error?: unknown) => {
        const reason = checkViolationReason(error);
        addNotification({
            type: "error",
            duration: reason ? 6000 : undefined,
            message: isNoSubscriptionError(error)
                ? "system:messages.noSubscription"
                : isPermissionDeniedError(error)
                  ? "system:messages.clientPermissionDenied"
                  : reason
                  ? `system:messages.checkErrors.${reason}`
                  : "system:messages.mutationError",
        });
    }, [addNotification]);


    return {
        ...notification,
        add: addNotification,
        addFormSubmitSucess,
        addFormSubmitError,
        addInvalidForm,
        addErrorIcon,
        addSuccessIcon,
        addMutationError,
    }
}
