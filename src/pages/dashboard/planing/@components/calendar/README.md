En este componente se muestra el calendario de la planificación de cada usuario.
Permite clonar semanas con una mecanica de arrastre de una sobre otra. La semana de destino se sustituye entera. Si la
de origen tiene recetas, al soltar se abre [cloneDialog](../cloneDialog/README.md) para elegir cuáles se mantienen, y
nada se clona hasta confirmar; si no tiene ninguna, se clona sin preguntar.
También marca días con propiedades especiales (eventos, la semana seleccionada...) para que sea mas visual para el nutricionista orientarse.
