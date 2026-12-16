# Fase 5 · UJELAB Shop

La tienda está implementada y tiene una demostración completa. **El responsable confirmó la ejecución manual de la consulta de esta fase** en el proyecto independiente de UJELAB. Los pasos siguientes se conservan como referencia para una base nueva; no hace falta repetir una instalación ya completada.

## Activación

1. Abre el proyecto **ynnzzqyhzsyxuhrqfsxv** de UJELAB en tu cuenta de Supabase.
2. Entra en **SQL Editor → New query**.
3. Copia todo el contenido de [202612150003_ujelab_shop.sql](supabase/migrations/202612150003_ujelab_shop.sql) y ejecútalo **una sola vez**. Requiere las tablas de cuentas de la fase 3.
4. La consulta final muestra el módulo **UJELAB Shop**, **0 productos** y la recepción de pedidos en **false**. No agrega productos, clientes ni pedidos ficticios.
5. Abre la administración con una cuenta nacional habilitada y entra en **UJELAB Shop**.
6. Crea las categorías y los productos reales. Cada producto permite nombre, código/SKU, descripción, precio en bolivianos, existencias, fotografía, categoría, destacado y estado.
7. En **Configuración**, revisa el WhatsApp y marca **Aceptar pedidos desde UJELAB Shop** cuando el catálogo esté listo.

El número de prueba autorizado es **+591 60172032**. Está incluido en la consulta y es editable desde el panel. Los enlaces de contacto usan el número que esté configurado al consultar la tienda.

La migración anterior del directorio ya fue ejecutada por el responsable según su confirmación. No hay que volver a ejecutar las fases 3 o 4 para instalar esta fase. Si todavía falta habilitar la primera cuenta nacional o el correo de registros, consulta [ACTIVACION-UJELAB.md](ACTIVACION-UJELAB.md).

## Vistas

- [UJELAB Shop](http://127.0.0.1:3010/shop/).
- [Tienda de demostración](http://127.0.0.1:3010/demo/shop/).
- [Administración de demostración](http://127.0.0.1:3010/demo/administracion/?seccion=shop).
- [Mis pedidos](http://127.0.0.1:3010/shop/pedidos/).
- [Mis pedidos de demostración](http://127.0.0.1:3010/demo/shop/pedidos/).

El generador también incluye cuatro HTML nuevos: [UJELAB-Shop.html](vista-previa/UJELAB-Shop.html), [UJELAB-Shop-demo.html](vista-previa/UJELAB-Shop-demo.html), [Mis-pedidos.html](vista-previa/Mis-pedidos.html) y [Mis-pedidos-demo.html](vista-previa/Mis-pedidos-demo.html). El catálogo real, las cuentas y los pedidos reales necesitan HTTP/HTTPS y conexión. El navegador integrado bloquea los archivos file://; la revisión visual se realizó por HTTP.

La demostración contiene seis productos ilustrativos con precios de ejemplo y dibujos vectoriales. Se guardan en un almacenamiento local separado, fuera de Supabase. **Restablecer ejemplo** recupera los datos iniciales de las demostraciones administrativas y vacía sus pedidos de prueba. El carrito tiene su propio almacenamiento por dispositivo.

## Flujo de un pedido

1. Cualquier visitante puede explorar el catálogo, buscar productos, elegir categoría, filtrar por disponibilidad y ordenar por precio o nombre.
2. El carrito guarda productos y cantidades en ese dispositivo. Si cambian el precio o las existencias, exige revisarlo antes de continuar.
3. Para guardar una solicitud real, el joven inicia sesión con una cuenta habilitada. El carrito permanece guardado y el acceso vuelve a la tienda.
4. El joven revisa nombre, celular, distrito, preferencia de retiro o envío y detalles opcionales. No se solicita una dirección privada en esta fase.
5. **Guardar pedido y preparar WhatsApp** registra la solicitud y muestra su código. Todavía no reserva existencias.
6. **Abrir WhatsApp** prepara el mensaje con código de pedido, productos, cantidades, total de productos y detalles para coordinar. **La persona pulsa Enviar en WhatsApp.** La plataforma no manda mensajes automáticamente.
7. El equipo nacional consulta el pedido en el panel, coordina disponibilidad, pago y entrega, y actualiza su estado.
8. El joven consulta el seguimiento en **Mis pedidos**, también disponible desde su cuenta. Puede cancelar una solicitud pendiente de confirmación.

La demostración permite revisar el mensaje sin abrir una conversación real. Los datos y las ilustraciones de ejemplo se mantienen fuera del catálogo real.

El precio mostrado es el total de productos. El costo de envío se coordina por WhatsApp y no está incluido en ese total. El registro del pago es manual; no se ha integrado una pasarela ni se realizan cobros o devoluciones de dinero desde la plataforma.

## Administración

- **Productos:** crear, editar, buscar, filtrar, publicar, destacar y archivar. Las unidades se gestionan por código/SKU; las presentaciones con existencias distintas pueden registrarse como productos separados.
- **Categorías:** crear, ordenar, editar y desactivar. Una categoría inactiva oculta sus productos del catálogo y bloquea nuevas solicitudes.
- **Pedidos:** buscar por código, nombre o celular, filtrar por estado, consultar productos y notas, coordinar con el cliente y registrar pago y entrega.
- **Exportar pedidos:** descarga los resultados visibles en CSV, incluido el contacto del comprador, para la administración nacional.
- **Configuración:** cambiar WhatsApp, mensaje del catálogo y recepción de pedidos. Pausar solicitudes conserva el catálogo y los pedidos existentes.
- **Historial nacional:** conserva los cambios de productos, categorías, configuración y pedidos.

El catálogo real comienza vacío. Los productos sin fotografía usan un marcador visual; las fotos reales se incorporan desde el editor o mediante una dirección HTTPS.

## Existencias y estados

| Acción | Resultado |
| --- | --- |
| Solicitar pedido | Queda por confirmar; no descuenta ni reserva unidades. |
| Confirmar pedido | La base comprueba todas las líneas y descuenta las unidades de forma atómica. |
| Registrar pago | Anota el pago coordinado fuera de la plataforma. Requiere un pedido confirmado. |
| Marcar entrega | Requiere un pedido confirmado con pago registrado. |
| Cancelar solicitud pendiente | La cierra sin modificar existencias. |
| Cancelar pedido confirmado | Repone sus unidades una sola vez. Si estaba pagado, queda una devolución pendiente. |
| Registrar devolución | Conserva el registro manual; no mueve dinero. |

Los pedidos cancelados o entregados no se reabren desde el panel. Una devolución de un pedido ya entregado necesita coordinarse fuera de este flujo.

Cada pedido conserva el nombre, código y precio de sus productos al solicitarlo. Un cambio posterior en el catálogo no reescribe pedidos anteriores. La base rechaza precios o cantidades manipulados. El guardado usa una clave de solicitud para que un reintento no cree el mismo pedido dos veces. Cada cuenta puede tener hasta cinco solicitudes pendientes.

La edición de productos y estados verifica su versión, para evitar que una pantalla antigua sobrescriba cambios de existencias u otro administrador.

## Permisos y fotografías

Solo la **administración nacional habilitada** gestiona la tienda. Un responsable distrital puede comprar como participante, pero su cargo no le permite consultar pedidos ajenos ni administrar productos.

Cada participante habilitado consulta exclusivamente sus propios pedidos y sus líneas. Los contactos no forman parte de las tablas públicas. Las cuentas nuevas, los pedidos, el directorio de iglesias y las 816 respuestas anónimas del censo son conjuntos separados.

Las fotografías usan el bucket público **ujelab-shop**, con imágenes JPG, PNG o WebP de hasta 3 MB. La subida se limita a la administración nacional y a la carpeta de productos. La consulta crea el bucket y las políticas de acceso. Su carácter público permite mostrar las fotografías en el catálogo, de acuerdo con el [modelo de acceso de Supabase Storage](https://supabase.com/docs/guides/storage/security/access-control).

El editor no borra archivos anteriores al cambiar una imagen. Esto evita romper referencias existentes; la limpieza de archivos sin uso puede realizarse posteriormente desde la administración de Storage. En la demostración, las imágenes subidas se conservan solo en el navegador y se limitan a 500 KB.

## Validación

- `npm run check`: TypeScript.
- `npm run build`: exportación estática y quince HTML de revisión.
- `npm run test:shop`: cálculos en centavos, carrito, enlaces de WhatsApp y flujo de demostración; además, **75 comprobaciones de permisos y pedidos** contra PostgreSQL/PGlite en memoria, con las migraciones de cuentas, iglesias y tienda instaladas juntas.
- Las pruebas comprueban precios manipulados, acceso ajeno, cuentas suspendidas, duplicación de solicitudes, límite de pendientes, falta de existencias, reposición, devoluciones, registros históricos, fotos, auditoría y conservación del censo.
- Revisión en el navegador integrado: filtros, carrito, formulario antes de guardar, mensaje de prueba, seguimiento, cancelación, confirmación administrativa, descuento de existencias, nuevo producto con precio decimal, configuración y diseño móvil de 390 y 320 píxeles.

No se enviaron mensajes de WhatsApp, no se realizaron cobros y no se ejecutaron consultas en el Supabase remoto durante esta fase.
