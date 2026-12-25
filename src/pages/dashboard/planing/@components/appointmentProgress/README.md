# Progreso de consultas

Fila de tarjetas dentro de los datos del cliente ([header](../header/README.md)).

- **[index.tsx](index.tsx)**: un anillo por temática del cliente, con los puntos tratados sobre el total (las 10
  primeras).
- **[assignTheme.tsx](assignTheme.tsx)**: la primera tarjeta, que asigna una temática desde una fecha. Sale siempre,
  aunque el progreso esté cargando o falle.
