# Novedades de la app (dashboard)

Lista de las novedades publicadas de la app (`APP_ROUTES.APP_UPDATES`), con los cambios de cada una
(título y texto). Las que el nutricionista aún no ha visto llevan la marca "Nueva".

- `index.tsx`: selector de rango de fechas (por defecto, el último mes) y la lista. Los datos salen de
  `useFetchUpdatesByDateRange` (`services/tanstack/data/updates.ts`, vista `nutri_updates`).
- `@components/updateCard.tsx`: una novedad (fecha, marca de nueva con botón "Marcar como vista", sus cambios y la nota y el comentario). Marcar como vista usa `useMarkUpdateSeen`; guardar la nota o el comentario también la marca.
- `styles.ts`: clases de los textos de vacío y error.
