# Cabecera de la planificación

Lo que hay encima de la tabla, a la izquierda del calendario: el nombre del cliente, los accesos a sus secciones, sus
datos y sus notas.

- **[titles.tsx](titles.tsx)**: el nombre del cliente.
- **[navigate.tsx](navigate.tsx)**: botones a tipos, medidas, recetas, dieta (con las peticiones pendientes) y
  consultas.
- **[collapsible.tsx](collapsible.tsx)**: datos del cliente, plegados con un resumen; abiertos, los campos de
  [fields.tsx](fields.tsx) y el [progreso de consultas](../appointmentProgress/README.md).
- **[notes.tsx](notes.tsx)**: notas del cliente, para escribirlas y verlas sin salir.
- **[hooks.ts](hooks.ts)**: peso, basal y factor de actividad de la semana de hoy (no la del calendario).
- **[keyboard.ts](keyboard.ts)**: `stopTableKeys`, para que escribir aquí no mueva la selección de la tabla.

Que los datos y las notas estén abiertos se recuerda al cambiar de cliente, hasta recargar
(`config.planingHeaderExpanded`).
