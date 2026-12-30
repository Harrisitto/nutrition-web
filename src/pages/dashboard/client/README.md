# Deportista

Lo que se sabe del cliente seleccionado y no cambia de un día a otro, en tres pestañas (`index.tsx`). Se abre con el botón «Deportista» de la planificación, en la ruta que antes era solo de medidas.

- **Cálculo** (`@components/calculation`): kcal del día sin entreno, con proteína y grasa objetivo.
- **Medidas**: la página de `../measures`, sin cambios.
- **Ficha** (`@components/record`): pendiente de diseñar.

La cabecera enseña la pauta vigente en las tres pestañas. El cálculo sigue montado al cambiar de pestaña para no perder lo que aún no se ha guardado, y empieza de nuevo al cambiar de cliente.

## Cálculo

Las cuentas están en `src/helpers/energy.ts`, sin nada de React:

1. **Basal según la fórmula**: Mifflin-St Jeor, Harris-Benedict (revisión de 1984), Ten Haaf 2014 o Cunningham. Se ven las cuatro. Se recomienda Cunningham si hay % de grasa, Ten Haaf si es un deportista entrenado y Mifflin en el resto.
2. **Basal que se usa**: se puede corregir a mano. Se guarda la diferencia con la fórmula, no el valor, para que siga al peso. Corregirlo fija la fórmula; elegir otra quita la corrección.
3. **Gasto sin entreno**: basal × factor de actividad, que va de 1 a 2,5. De partida, el registrado o el que pone la base si no hay ninguno (`user_measurements_bmr`).
4. **Ajuste**: el sugerido para el objetivo (−300, 0 o +300) o uno escrito a mano.
5. **Base del día**: gasto + ajuste. Si se escribe la base, lo que cambia es el ajuste.

Los hidratos son lo que queda hasta la base, no un objetivo.

Peso, altura, % de grasa, fecha de nacimiento y sexo son los del perfil y los de Medidas. Se ven en una franja y se corrigen en la ventana de «Editar datos», que los guarda allí: solo lo que cambia, y las medidas con la fecha de hoy.

Una **pauta** es el cálculo con una fecha «desde». La vigente es la última cuya fecha ha llegado y las anteriores se quedan en el historial. No puede empezar antes de hoy y se puede borrar mientras no haya empezado.

## Provisional

- Las pautas se guardan en la caché de TanStack Query (`src/services/tanstack/user/energyPlans.ts`) y se pierden al recargar. Falta su tabla en la base de datos.
- La planificación sigue usando `get_bmr`, no este cálculo.
- Mifflin está aquí y en la base (`user_measurements_bmr`). Falta acordar si las cuatro fórmulas se calculan allí.
- Los ids de peso, altura y % de grasa (`MEASURE_IDS`) están escritos en la web: la base solo da el del factor.

El aviso amarillo de la pestaña lo dice y se quita cuando las dos cosas estén hechas.
