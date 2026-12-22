# Aviso legal

Página pública en `APP_ROUTES.LEGAL_NOTICE` (`/legal-notice`) con los datos del titular del sitio que exige
el art. 10 de la LSSI: identidad (nombre, NIF, domicilio), correo de contacto, datos registrales y de
colegiación si los hay, objeto del sitio y enlace a la política de privacidad.

Los datos están en `owner.ts` y **los tiene que rellenar el titular**: no se inventan. Mientras `name`,
`taxId` y `address` sean `null` (`isLegalOwnerComplete` es false):

- la ruta enseña la página 404 (`pages/error/NotFoundPage`),
- el enlace del pie de `pages/info/info.tsx` no se muestra.

Al rellenarlos, la página y el enlace aparecen solos. Los textos están en `data:legalNotice.*`.
