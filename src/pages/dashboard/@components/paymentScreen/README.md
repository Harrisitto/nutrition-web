En esta pagina se encuentra el componente de pago.
Se redirige a la pagina de suscripción para que el nutricionista pueda realizar el pago y acceder a las funcionalidades premium de la aplicación.
Cuando el nutricionista realiza el pago, se redirige a la pagina de dashboard para que pueda continuar con su trabajo.

Los textos están en `data:payment.*`. `subscriptionTerms.tsx` es el aviso de condiciones (mensual, renovación automática, cuota según clientes y cómo cancelar) que se muestra bajo el botón de suscribirse, aquí y en el banner del plan gratis de `configuration/inviteClient`. Como esta pantalla bloquea la configuración, lleva también los botones de cuenta: gestionar suscripción, descargar mis datos, eliminar cuenta y cerrar sesión (`configuration/authManagement/components/buttons.tsx`).

El diálogo de eliminar cuenta (`DeleteAccount`) incluye la descarga de los datos de todos los clientes y no depende de la suscripción, así que también funciona aquí.
