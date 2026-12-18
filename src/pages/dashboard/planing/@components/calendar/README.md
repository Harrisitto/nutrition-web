En este componente se muestra el calendario de la planificación de cada usuario.
Permite clonar semanas con una mecanica de arrastre de una sobre otra. Al soltar se abre
[cloneDialog](../cloneDialog/index.tsx): avisa de que la semana de destino se sustituye entera y deja elegir qué
recetas sin fijar se mantienen (las fijas, siempre), una a una o la misma comida de todos los días. Nada se clona hasta confirmar.
También marca días con propiedades especiales (eventos, la semana seleccionada...) para que sea mas visual para el nutricionista orientarse.
