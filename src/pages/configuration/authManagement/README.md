Esta sección agrupa la gestión de la cuenta del nutricionista: cambio de idioma de la aplicación, cierre de sesión y acceso al portal de cliente de Stripe para gestionar la suscripción.


Además de eso:

- **Suscripción**: `ManageSubscription` (en `components/buttons.tsx`) abre el portal de Stripe; también lo usa la pantalla de pago (`dashboard/@components/paymentScreen`), que bloquea la configuración.
- **Política de privacidad**: enlace al final de la sección.
- **Derechos sobre los datos (RGPD arts. 15, 17 y 20)**:
  - `DownloadData` llama a `useExportData` (RPC `user_export_data`) y descarga `ezfood-datos-AAAA-MM-DD.json`. No incluye los datos de los clientes. La función solo existe en la base local por ahora: su tipo está a mano en `services/supabase/database.ts` y hay que quitarlo al regenerar `types.ts`.
  - `DeleteAccount` abre un `<dialog>` modal que explica qué se borra y qué se conserva. El botón de confirmar solo se activa al escribir el correo propio, y no se lanza ninguna petición antes. Llama a `useDeleteAccount` (función `delete-account`), que al terminar cierra la sesión local (`signOut({ scope: "local" })`) y vuelve a la portada. Si falla, el diálogo avisa de que la cuenta no se ha eliminado y se puede reintentar. Muestra el correo de contacto de `legalNotice/owner.ts` como alternativa.
