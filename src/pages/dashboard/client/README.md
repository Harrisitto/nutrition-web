# Deportista

Lo que se sabe del cliente seleccionado y no cambia de un día a otro, en tres pestañas (`index.tsx`). Se abre con el botón «Deportista» de la planificación, en la ruta que antes era solo de medidas.

- **Cálculo** (`@components/calculation`): kcal del día sin entreno, con proteína y grasa objetivo.
- **Medidas** (`@components/measures`): lo medido, con la única gráfica del peso.
- **Historial** (`@components/history`): lo que se ha pautado.

La cabecera enseña la pauta vigente, y la siguiente si ya está guardada, en todas las pestañas. El cálculo sigue montado al cambiar de pestaña para no perder lo que aún no se ha guardado, y empieza de nuevo al cambiar de cliente.

## Cálculo

Las cuentas están en `src/helpers/energy.ts`, sin nada de React:

1. **Basal**: Mifflin-St Jeor, Harris-Benedict (revisión de 1984), Ten Haaf 2014, Cunningham o «Manual». Se ven las cuatro fórmulas. Se recomienda Cunningham si hay % de grasa, Ten Haaf si es un deportista entrenado (marcado de partida) y Mifflin en el resto. Esa casilla se guarda con la pauta, no en el perfil: solo sirve para elegir fórmula. El manual es un valor fijo: no cambia con el peso, y la pantalla dice desde cuándo está y con qué peso.
2. **Factor de actividad**, de 1 a 2,5 y sin contar el entreno. De partida, el registrado o el que pone la base si no hay ninguno (`user_measurements_bmr`).
3. **Corrección**: lo que gasta de más o de menos frente a basal × factor. 0 de partida, escrita a mano o sacada de «Comparar pesos».
4. **Gasto sin entreno**: basal × factor + corrección.
5. **Ajuste**: el sugerido para el objetivo (−300, 0 o +300) o uno escrito a mano.
6. **Base del día**: gasto + ajuste. Si se escribe la base, lo que cambia es el ajuste.

Proteína y grasa llevan un solo valor en g/kg (1,5 y 0,8 de partida). Quien quiera un rango pulsa «Añadir máximo». Los hidratos son lo que queda hasta la base, no un objetivo: con rango, su mínimo sale con el máximo de las otras dos, y al revés.

Peso, altura, % de grasa, fecha de nacimiento y sexo son los del perfil y los de Medidas. El peso es el de esta semana (`get_weight`), el mismo que usa la planificación. Se ven en una franja y se corrigen en la ventana de «Editar datos», que los guarda allí: solo lo que cambia, con la fecha de hoy y dentro de unos límites para cazar errores de tecleo (`MEASURE_RANGES`).

Las explicaciones largas (qué significa cada factor, qué es la corrección) van plegadas debajo de su fila. A la vista queda una línea con lo que hace falta para rellenar la casilla, y los avisos.

Los campos son `NumberField` y no `useForm`: se recalculan unos a otros mientras se escribe.

### Pautas

Una **pauta** es el cálculo con una fecha «desde». La vigente es la última cuya fecha ha llegado y las anteriores se quedan en el historial. Hay una por fecha: guardar otra ese día la sustituye. Puede empezar hoy o después (se propone el lunes siguiente) y se cambia o se borra hasta el día en que empieza, incluido.

El cálculo se abre con la última pauta guardada, aunque no haya empezado.

Con cambios sin guardar pregunta antes de salir (`src/hooks/navigation/unsavedChanges.ts`): al volver a la planificación, en la barra lateral, al elegir otro cliente, al abrir una semana desde el Historial y al recargar o cerrar. Cuenta como cambio lo que daría una pauta distinta de la guardada; la fecha «desde» sola, no. Con el botón Atrás del navegador no pregunta: `HashRouter` no deja parar esa navegación.

### El peso y lo planificado

Las cuentas están en `src/helpers/weightTracking.ts`. El peso esperado de cada semana sale de lo planificado y empieza de nuevo con cada pauta.

- **Aviso**: las tres últimas semanas con peso, a más de medio kilo de lo esperado y hacia el mismo lado. Las dos primeras de la pauta son la referencia y no cuentan. Desaparece al corregir, o si ya hay guardada una pauta con otra corrección.
- **«Comparar pesos»**: lo que ha cambiado el peso entre dos semanas de la pauta vigente frente a lo que tocaba, a 7.700 kcal por kilo. Enseña el cumplimiento que ha apuntado el cliente. Nada se aplica solo.
- **La corrección nueva se suma a la de la pauta vigente**, porque esas semanas ya se planificaron con ella. Si se cambia la fórmula o el factor, la pantalla avisa de que hay que revisarla.

Cada nutricionista puede quitar las dos cosas en Configuración (`config.defaults.compareWeight`). La casilla de la corrección sigue.

## Medidas

- **Peso**: la media de cada semana, una línea en cada cambio de pauta y, a trazos, el peso esperado, que empieza de nuevo con cada pauta. Debajo, cómo ha ido con cada una. Ese resumen cuenta todas las semanas de la pauta aunque la gráfica enseñe solo una parte. El ritmo es la pendiente de la recta que mejor se ajusta, como en el historial de las consultas.
- **La semana es de la pauta que valía su lunes.** Si una empieza a mitad de semana, esos días se quedan en la anterior.
- **Las demás medidas**: una gráfica por medida, cada una con su escala. De partida, las que tienen dos registros o más en esas fechas. La lista sale del catálogo (`catalog_measurements`): una medida nueva aparece sola.
- **Registros**: lo apuntado cada día, también desde la app. El lápiz abre la misma ventana que «Registrar medidas», con ese día.
- **«Registrar medidas»**: todas las medidas de un día a la vez. La base solo admite una de cada por día, así que si ya existe se corrige, y si se vacía se borra. La ventana avisa antes de las dos cosas. Si falla alguna, sigue abierta y al reintentar solo se envía lo que falta (`useSaveMeasures`, que también usa «Editar datos»).

## Historial

- **Lo pautado cada semana** (`plannedWeeks.tsx`): media diaria en g/kg de hidratos, proteína y grasa, contando solo los días planificados y con el intra incluido. Una gráfica por macro.
- **Día a día** (`plannedDays.tsx`): el calendario y, al lado, la semana que se toca. Debajo en pantallas estrechas.
  - **Calendario** (`weeksCalendar.tsx`): una fila por semana, de la más reciente a la más antigua, con el macro elegido de cada día y su media. El macro se elige encima, porque solo cambia el calendario. El color va del día más bajo al más alto de esas fechas: compara al cliente consigo mismo, sin umbrales. Encima de las semanas, su pauta y su mes cuando cambian; una semana entre dos meses es del que tiene más días. Empieza en la primera semana con algo planificado.
  - **Semana** (`weekDetail.tsx`): medias de los tres macros y peso, con el dato de la semana anterior, y los tres macros de cada día. Las barras van de cero al día más alto de esas fechas. De partida, la última semana con algo planificado. El botón la abre en la planificación.
- **Día planificado**: el que tiene comida y cena. El desayuno no se pide, porque hay quien no lo hace. El de una carrera, desayuno y cena.
- **Cambios de pauta**: las guardadas, con lo que salía al guardarlas.

Las fechas son las mismas en Medidas y en el Historial (`periodState.ts`): 3, 6 o 12 meses, o a mano hasta dos años. Las dos pestañas usan la misma gráfica (`timelineChart.tsx`).

## Provisional

- Las pautas se guardan en la caché de TanStack Query (`src/services/tanstack/user/energyPlans.ts`) y se pierden al recargar. Falta su tabla en la base de datos.
- El peso esperado lo tiene que dar la base. Mientras, `src/services/tanstack/user/weightWeeks.ts` no devuelve semanas: ni aviso ni «Comparar pesos».
- La planificación sigue usando `get_bmr`, no este cálculo.
- La base del día de la cabecera y del historial es la que salía al guardar la pauta. La vigente tendrá que ser la de la base, con el peso de la semana.
- Mifflin está aquí y en la base (`user_measurements_bmr`). Falta acordar si las cuatro fórmulas se calculan allí.
- Lo pautado cada semana se calcula en la web y se pide semana a semana (`src/services/tanstack/user/plannedWeeks.ts`), porque la base usa un solo peso para todo el rango. Qué días cuentan como planificados lo dice la base (`user_planning_days_planned`). La base tiene que dar las semanas hechas.
- Los límites de las medidas y las 7.700 kcal por kilo están escritos en la web, y tienen que salir de la base. Los ids de las medidas ya salen de ella (`useMeasureIds`).

El aviso amarillo lo dice y se quita cuando esté hecho.
