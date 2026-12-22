Esta sección permite al nutricionista invitar a nuevos clientes a la aplicación, ver las invitaciones que ya ha enviado y gestionar los clientes que ya tiene vinculados a su cuenta.

Se divide en tres bloques: formulario para invitar a un cliente con el código exacto que este le da y un mensaje (RPC `invite_client`), listado de las invitaciones pendientes con su mensaje, fecha de envío y de caducidad (caducan solas a los 7 días, no se pueden revocar), y listado de los clientes ya vinculados (con opción a eliminarlos, RPC `remove_client`).

Encima del botón de enviar hay un aviso de responsabilidad: invitar solo a quien haya pedido los servicios, se verán sus datos de salud al aceptar y hay que usarlos solo para asesorarle y mantenerlos confidenciales. Eliminar un cliente pide confirmación con `window.confirm` (con su nombre). El banner del plan gratis muestra, junto al botón de suscribirse, las condiciones de la suscripción (`paymentScreen/subscriptionTerms.tsx`).
