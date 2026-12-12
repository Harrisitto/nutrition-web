# Pantalla de novedades sin ver (dashboard)

Pantalla que bloquea el dashboard (`ScreenUpdatesForm`) mientras haya novedades de la app sin ver
(`useFetchUnseenUpdates`). Enseña una a una, de la más reciente a la más antigua, sus cambios y pide (componente compartido `components/shared/updates/feedback.tsx`, que también usa la página de novedades):

- una nota de 1 a 5 estrellas (opcional);
- un comentario (opcional, máximo 1000 caracteres).

"Continuar" guarda el feedback con `useSaveUpdateFeedback` (`catalog_update_feedback`, `seen: true`), lo que
saca esa novedad de la lista y pasa a la siguiente. Cuando no quedan, se muestra el dashboard.
