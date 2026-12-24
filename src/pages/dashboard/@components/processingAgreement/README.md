Pantalla del contrato de encargo de tratamiento de datos (art. 28 del RGPD): el nutricionista trata datos de salud de sus clientes por cuenta de EzFood.

**Estado: activa con la versión 1, un texto de prueba para el periodo de pruebas que todavía NO ha revisado un abogado.** El texto está en `public/processingAgreement/langEs.txt` y `langEn.txt`. La pantalla se muestra cuando la base de datos marca el contrato como pendiente; la activación en la base de datos es la migración `20261224100000_activate_processing_agreement.sql` (en `../supabase`). Con `PROCESSING_AGREEMENT_VERSION = null` (en `agreement.ts`) la pantalla se oculta.

Cuando llegue el texto definitivo:
1. Sustituir los dos textos.
2. Poner la versión 2 en `agreement.ts`.
3. Añadir la versión 2 con su `required_from` en la base de datos (migración nueva en `../supabase`).

Funcionamiento: el dashboard la muestra si la constante no es `null` y `nutri_profile.processing_agreement_pending === true` (columna de solo lectura que llega con el `select()` del perfil), justo después de comprobar que el perfil existe y antes del paywall. El texto se carga con `useFetchTxt` (devuelve "" si el fichero no existe) en una región con scroll y foco. El botón "Aceptar y continuar" está desactivado hasta marcar la casilla y que el texto haya cargado y no esté vacío; al aceptar llama a la RPC `nutri_profile_accept_processing_agreement(p_version)` (`useAcceptProcessingAgreement`, en `services/tanstack/auth/mutate.ts`) y actualiza la caché del perfil con la fila devuelta. Quien no acepte puede descargar sus datos, eliminar la cuenta o cerrar sesión.

Textos en `data:processingAgreement.*`. La RPC y las columnas están tipadas a mano en `services/supabase/database.ts` hasta que se regeneren los tipos.
