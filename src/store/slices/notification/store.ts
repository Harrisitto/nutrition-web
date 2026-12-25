import { createSlice } from "@reduxjs/toolkit";

export interface Notification {
    id: string;
    type: "success" | "error" | "info";
    message?: string;
    // Valores para interpolar en el mensaje (clave i18n)
    params?: Record<string, string | number>;
    duration?: number; // Duration in milliseconds
    // Botón del aviso; `label` es una clave i18n. Pulsarlo cierra el aviso
    action?: { label: string; onClick: () => void };
}

export interface NotificationState {
    notifications: Notification[];
}


const initialState: NotificationState = {
    notifications: []
}

const NotificationSlice = createSlice({
    name: "notification",
    initialState,
    reducers: {
        add: (state: typeof initialState, action: { payload: Notification }) => {
            if (state.notifications.some(n => n.id === action.payload.id)) {
                return; // Avoid adding duplicate notifications
            }
            // Solo un aviso con botón a la vez: dos «Deshacer» iguales no dirían qué deshace cada uno
            if (action.payload.action) {
                state.notifications = state.notifications.filter(n => !n.action);
            }
            state.notifications.push(action.payload);
        },
        remove: (state: typeof initialState, action: { payload: { id: string } }) => {
            state.notifications = state.notifications.filter(n => n.id !== action.payload.id);
        },
        clear: (state: typeof initialState) => {
            state.notifications = [];
        }
    }
});

export const { add, remove, clear } = NotificationSlice.actions;
export default NotificationSlice.reducer;
