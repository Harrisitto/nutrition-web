# Aviso legal

Página pública en `APP_ROUTES.LEGAL_NOTICE` (`/legal-notice`) con los datos del titular del sitio que exige
el art. 10 de la LSSI: identidad (nombre, NIF, domicilio), correo de contacto, datos registrales y de
colegiación si los hay, objeto del sitio y enlace a la política de privacidad.

Los datos **no están en el repositorio**, que es público: `owner.ts` los lee al compilar de
`VITE_LEGAL_OWNER_NAME`, `VITE_LEGAL_OWNER_TAX_ID` y `VITE_LEGAL_OWNER_ADDRESS`, que el titular pone en el
`.env` del equipo desde el que publica (`.env.example` tiene los nombres). Vite los incluye en el JavaScript
compilado, así que solo deben estar ahí si se van a publicar. Mientras falte alguno (`isLegalOwnerComplete`
es false):

- la ruta enseña la página 404 (`pages/error/NotFoundPage`),
- el enlace del pie de `pages/info/info.tsx` no se muestra.

Al rellenarlos, la página y el enlace aparecen solos. Los textos están en `data:legalNotice.*`.
