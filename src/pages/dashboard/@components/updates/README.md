# Pantalla de novedades sin ver (dashboard)

Pantalla que bloquea el dashboard (`ScreenUpdatesForm`) mientras haya novedades de la app sin ver
(`useFetchUnseenUpdates`). No incluye las publicadas antes de crear la cuenta del nutricionista
(`created_at` de su perfil); esas siguen en la página de novedades.

Con **una** novedad sin ver, enseña sus cambios y pide (componente compartido `components/shared/updates/feedback.tsx`, que también usa la página de novedades):

- una nota de 1 a 5 estrellas (opcional);
- un comentario (opcional, máximo 1000 caracteres).

"Continuar" guarda el feedback con `useSaveUpdateFeedback` (`catalog_update_feedback`, `seen: true`).

Con **varias**, salen todas juntas, de la más reciente a la más antigua, sin nota ni comentario (se pueden
poner desde la página de novedades). "Continuar" las marca todas como vistas con `useMarkUpdateSeen`.

Cuando no quedan, se muestra el dashboard.
