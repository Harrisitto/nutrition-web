Pantalla del contrato de encargo de tratamiento de datos (art. 28 del RGPD): el nutricionista trata datos de salud de sus clientes por cuenta de EzFood.

**Estado: INACTIVA.** `PROCESSING_AGREEMENT_VERSION` (en `agreement.ts`) vale `null` y con ese valor `dashboard/index.tsx` no muestra la pantalla. **El texto del contrato es un borrador pendiente de revisión por un abogado y NO está en este repositorio público.**

Para activarla:
1. Poner el texto final en `public/processingAgreement/langEs.txt` y `langEn.txt`.
2. Poner el número de versión en `agreement.ts`.
3. Activar esa versión en la base de datos (migración pendiente en `../supabase`).

Funcionamiento: el dashboard la muestra si la constante no es `null` y `nutri_profile.processing_agreement_pending === true` (columna de solo lectura que llega con el `select()` del perfil), justo después de comprobar que el perfil existe y antes del paywall. El texto se carga con `useFetchTxt` (devuelve "" si el fichero no existe) en una región con scroll y foco. El botón "Aceptar y continuar" está desactivado hasta marcar la casilla y que el texto haya cargado y no esté vacío; al aceptar llama a la RPC `nutri_profile_accept_processing_agreement(p_version)` (`useAcceptProcessingAgreement`, en `services/tanstack/auth/mutate.ts`) y actualiza la caché del perfil con la fila devuelta. Quien no acepte puede descargar sus datos, eliminar la cuenta o cerrar sesión.

Textos en `data:processingAgreement.*`. La RPC y las columnas están tipadas a mano en `services/supabase/database.ts` hasta que se regeneren los tipos.
