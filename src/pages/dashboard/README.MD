Esta es la pagina principal del dashboard de la aplicación. Desde aquí, los nutricionistas pueden acceder a todas las funcionalidades de la aplicación, incluyendo la gestión de clientes, la planificación de dietas y el seguimiento del progreso de los clientes.

En el indice de esta pagina tenemos una parte que bloquea y maneja el flujo de creación de clientes, suscripción y nombre del nutricionista.
La otra parte, en cambio redirije el nutricionista a las diferentes rutas que hay en la aplicación.

Las rutas que trabajan sobre el cliente seleccionado (planificación, preset, deportista, recetas del cliente, dieta del cliente, carreras y formulario de cita) van envueltas en `ClientGate`, que monta `@components/healthDataGate` con `key` = cliente seleccionado: si el cliente ha retirado su consentimiento de datos de salud se muestra un aviso en lugar de la página. Quedan fuera las que son del nutricionista o de todos sus clientes (dietas, configuración, lista y calendario de citas).

Justo después de comprobar que existe el perfil y antes del paywall, si `PROCESSING_AGREEMENT_VERSION` (`@components/processingAgreement/agreement.ts`) no es `null` y `nutri_profile.processing_agreement_pending` es `true`, se muestra `ScreenProcessingAgreement` (contrato de encargo de tratamiento, art. 28 RGPD). **Está activa con la versión 1, un texto de prueba todavía sin revisar por un abogado** (con la constante a `null` se oculta): ver el README de esa carpeta.


