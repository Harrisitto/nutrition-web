# Cabecera de la planificación

Lo que hay encima de la tabla, a la izquierda del calendario: el nombre del cliente, los accesos a sus secciones, sus
datos y sus preferencias alimenticias. Las notas están en la [botonera](../toolbar/README.md).

- **[titles.tsx](titles.tsx)**: el nombre del cliente.
- **[navigate.tsx](navigate.tsx)**: botones a tipos, medidas, recetas, dieta (con las peticiones pendientes) y
  consultas.
- **[section.tsx](section.tsx)**: `HeaderSection`, el apartado plegable que comparten los dos siguientes.
- **[collapsible.tsx](collapsible.tsx)**: datos del cliente, plegados con un resumen; abiertos, los campos de
  [fields.tsx](fields.tsx) y el [progreso de consultas](../appointmentProgress/README.md).
- **[foodPreferences.tsx](foodPreferences.tsx)**: preferencias alimenticias del cliente, solo para verlas. «Alimentos»
  son dietas, alergias e intolerancias (vista `user_ingredient_tags`); «Recetas», las etiquetas de recetas (vista
  `user_recipe_tags`).
- **[hooks.ts](hooks.ts)**: peso, base del día y de dónde sale (basal y factor de actividad, o gasto fijo), de la semana de
  hoy (no la del calendario).
- **[keyboard.ts](keyboard.ts)**: `stopTableKeys`, para que escribir aquí no mueva la selección de la tabla.

Qué apartados están abiertos (datos y preferencias) se recuerda al cambiar de cliente, hasta recargar
(`config.planingHeaderExpanded`).
