En este componente se muestra el calendario de la planificación de cada usuario.
Permite clonar semanas con una mecanica de arrastre de una sobre otra. La semana de destino se sustituye entera. Si la
de origen tiene recetas, al soltar se abre [cloneDialog](../cloneDialog/README.md) para elegir cuáles se mantienen, y
nada se clona hasta confirmar; si no tiene ninguna, se clona sin preguntar.
También marca días con propiedades especiales (eventos, la semana seleccionada...) para que sea mas visual para el nutricionista orientarse.

Enseña 4 semanas: al entrar, la anterior a la seleccionada, la seleccionada y las dos siguientes. Las flechas las mueven
de una en una y el selector de año salta al mismo punto de otro año. Pulsar otra semana de las que se ven no recoloca
el calendario (no se mueve bajo el ratón); solo se recoloca si la semana seleccionada cambia y queda fuera. El mes de
la cabecera es el del jueves de la segunda fila. Para clonar en una semana que no se ve, primero hay que llevarla a la
vista con las flechas. La leyenda de colores va en la cabecera, solo con los puntos: cada uno dice lo que es al pasar
el ratón.
