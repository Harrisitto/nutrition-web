# Deportista

Lo que se sabe del cliente seleccionado y no cambia de un día a otro, en tres pestañas (`index.tsx`). Se abre con el botón «Deportista» de la planificación, en la ruta que antes era solo de medidas.

- **Cálculo** (`@components/calculation`): kcal del día sin entreno, con proteína y grasa objetivo.
- **Medidas** (`@components/measures`): lo medido, con la única gráfica del peso.
- **Historial** (`@components/history`): lo que se ha pautado.

La cabecera enseña la pauta vigente, y la siguiente si ya está guardada, en todas las pestañas. El cálculo sigue montado al cambiar de pestaña para no perder lo que aún no se ha guardado, y empieza de nuevo al cambiar de cliente.

## Cálculo

Las fórmulas del basal están en la base de datos: la web las enseña con su nombre y su descripción (`catalog_energy_algorithms`) y le pide el basal de cada una (`shared_basal`). Una fórmula nueva aparece sola. Las demás cuentas, las que cambian mientras se escribe, están en `src/helpers/energy.ts`, sin nada de React:

1. **Basal**, con la fórmula elegida. Se recomienda Cunningham si hay % de grasa, Ten Haaf si es un deportista entrenado (marcado de partida) y Mifflin en el resto. Esa casilla no se guarda: solo sirve para elegir fórmula.
2. **Factor de actividad**, sin contar el entreno. Es el de esta semana en Medidas y se cambia allí; si no hay ninguno, el que pone la base. La ayuda explica seis, de 1,2 a 2 o más, y encima dice qué preguntar al cliente para elegir.
3. **Corrección**: lo que gasta de más o de menos frente a basal × factor. 0 de partida.
4. **Gasto sin entreno**: basal × factor + corrección. «Gasto fijo» es para quien ya tiene una estimación de su gasto sin entreno, con la actividad diaria incluida: se escribe entero, no lleva factor ni corrección y no cambia con el peso.
5. **Ajuste**: el sugerido para el objetivo (−300, 0 o +300) o uno escrito a mano. El objetivo es el signo del ajuste, no un dato aparte.
6. **Base del día**: gasto + ajuste. Si se escribe la base, lo que cambia es el ajuste.

Proteína y grasa llevan un solo valor en g/kg (1,5 y 0,8 de partida). Quien quiera un rango pulsa «Añadir máximo». Los hidratos son lo que queda hasta la base, no un objetivo: con rango, su mínimo sale con el máximo de las otras dos, y al revés.

Peso, altura, % de grasa, edad y factor son los de esta semana según la base (`shared_body_data`), los mismos que usa la planificación. La base pone un valor por defecto a lo que no está registrado; aquí no se usa: sale como dato que falta y no deja guardar una fórmula que lo necesite. Se ven en una franja y se corrigen en la ventana de «Editar datos», que los guarda en el perfil y en Medidas: solo lo que cambia, con la fecha de hoy y dentro de unos límites para cazar errores de tecleo (`MEASURE_RANGES`).

Las explicaciones largas (qué significa cada factor, qué es la corrección) van plegadas debajo de su fila. A la vista queda una línea con lo que hace falta para rellenar la casilla, y los avisos.

Los campos son `NumberField` y no `useForm`: se recalculan unos a otros mientras se escribe.

### Pautas

Una **pauta** es el cálculo con una fecha «desde» (`src/services/tanstack/user/energyPlans.ts`, vista `user_energy_plans`). Solo se guarda lo que se decide: fórmula, corrección o gasto fijo, ajuste, proteína, grasa y motivo. El basal, el gasto y los gramos se calculan cada vez. La vigente es la última cuya fecha ha llegado y las anteriores se quedan en el historial. Hay una por fecha: guardar otra ese día la sustituye. Puede empezar hoy o después (se propone el lunes siguiente o, si ya hay una guardada para más adelante, su fecha) y se cambia o se borra hasta el día en que empieza, incluido.

La base la usa desde su fecha para el gasto de cada día: el balance de la planificación y las consultas, y lo que se genere o se reajuste después. Sin pauta, el gasto es Mifflin × factor. Guardarla no cambia las comidas ya planificadas, y el formulario dice cuántos días hay desde esa fecha.

El cálculo se abre con la última pauta guardada, aunque no haya empezado.

La tecla 7 o el botón «Pauta» de la planificación abren esta pantalla en Cálculo. No hay una ventana aparte a propósito: para cambiar una pauta hacen falta el peso, la fórmula y el historial, y así solo se guarda en un sitio.

Con cambios sin guardar pregunta antes de salir (`src/hooks/navigation/unsavedChanges.ts`): al volver a la planificación, en la barra lateral, al elegir otro cliente, al abrir una semana desde el Historial y al recargar o cerrar. Cuenta como cambio lo que daría una pauta distinta de la guardada; la fecha «desde» sola, no. Con el botón Atrás del navegador no pregunta: `HashRouter` no deja parar esa navegación.

### El peso y lo planificado

Oculto hasta que la base calcule el peso esperado (`IS_WEIGHT_TRACKING_READY`, en `src/services/tanstack/user/weightWeeks.ts`), junto con su opción de Configuración. Esto es lo que hace al activarlo.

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
- **«Registrar medidas»**: las medidas de un día a la vez. La altura (se cambia en «Editar datos») y las escalas del 1 al 10 (las puntúa el cliente en la app) solo salen si ese día tienen algo apuntado, para corregirlo. La base solo admite una de cada por día, así que si ya existe se corrige, y si se vacía se borra. La ventana avisa antes de las dos cosas. El factor de actividad lleva la misma ayuda que en Cálculo (`activityLevels.tsx`), con el que se escribe marcado. Si falla alguna, sigue abierta y al reintentar solo se envía lo que falta (`useSaveMeasures`, que también usa «Editar datos»).

## Historial

- **Lo pautado cada semana** (`plannedWeeks.tsx`): media diaria en g/kg de hidratos, proteína y grasa, contando solo los días planificados y con el intra incluido. Una gráfica por macro.
- **Día a día** (`plannedDays.tsx`): el calendario y, al lado, la semana que se toca. Debajo en pantallas estrechas.
  - **Calendario** (`weeksCalendar.tsx`): una fila por semana, de la más reciente a la más antigua, con el macro elegido de cada día y su media. El macro se elige encima, porque solo cambia el calendario. El color va del día más bajo al más alto de esas fechas: compara al cliente consigo mismo, sin umbrales. Encima de las semanas, su pauta y su mes cuando cambian; una semana entre dos meses es del que tiene más días. Empieza en la primera semana con algo planificado.
  - **Semana** (`weekDetail.tsx`): medias de los tres macros y peso, con el dato de la semana anterior, y los tres macros de cada día. Las barras van de cero al día más alto de esas fechas. De partida, la última semana con algo planificado. El botón la abre en la planificación.
- **Día planificado**: el que tiene comida y cena. El desayuno no se pide, porque hay quien no lo hace. El de una carrera, desayuno y cena.
- **Cambios de pauta**: las guardadas, con la base del día en que empezó cada una. La de la cabecera es la de hoy, con el peso de esta semana, y por eso puede ser otra.

Las fechas son las mismas en Medidas y en el Historial (`periodState.ts`): 3, 6 o 12 meses, o a mano hasta dos años. Las dos pestañas usan la misma gráfica (`timelineChart.tsx`).

## Provisional

- El peso esperado lo tiene que dar la base. Mientras, el seguimiento del peso está oculto.
- Lo pautado cada semana se calcula en la web y se pide semana a semana (`src/services/tanstack/user/plannedWeeks.ts`), porque la base usa un solo peso para todo el rango. Qué días cuentan como planificados lo dice la base (`user_planning_days_planned`), que no admite más de 60 días: los rangos largos se piden en trozos. La base tiene que dar las semanas hechas.
- Los límites de las medidas y las 7.700 kcal por kilo están escritos en la web, y tienen que salir de la base. Los ids de las medidas ya salen de ella (`useMeasureIds`).
