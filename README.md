# UJELAB · Plataforma institucional

La plataforma incluye la landing juvenil, el observatorio público con filtros combinados sobre los 22 campos del censo, cuentas y administración, directorio y mapa de iglesias, UJELAB Shop y la red de talentos y profesionales. El responsable confirmó la ejecución manual de las consultas del directorio, UJELAB Shop y talentos, y la publicación en [ujelab.vercel.app](https://ujelab.vercel.app). La validación del correo y la primera cuenta nacional siguen pendientes de confirmación. Las páginas públicas y las demostraciones se generan también como vistas HTML locales.

## Abrir la revisión

- [Landing UJELAB](vista-previa/UJELAB.html).
- [Observatorio Juvenil](vista-previa/Observatorio.html).
- [Directorio de iglesias](vista-previa/Iglesias.html).
- [UJELAB Shop · Demostración](vista-previa/UJELAB-Shop-demo.html).
- [Red de talentos · Demostración](vista-previa/Talentos-demo.html).
- [Acceso](vista-previa/Acceso.html).
- [Demostración administrativa](vista-previa/Administracion-demo.html).
- [Guía de activación del proyecto independiente](ACTIVACION-UJELAB.md).
- [Activación del directorio y mapa](FASE-4-IGLESIAS.md).
- [Activación y uso de UJELAB Shop](FASE-5-UJELAB-SHOP.md).
- [Activación y uso de la red de talentos](FASE-6-RED-TALENTOS.md).
- [Cierre técnico y publicación](FASE-7-CIERRE.md).

La landing, el observatorio, el mapa vectorial y las demostraciones incluyen los recursos necesarios para revisarse sin conexión. Los enlaces permiten pasar de una página a otra. Las cuentas y el directorio reales necesitan abrir la web por HTTP o HTTPS con conexión. Las rutas incluyen `/`, `/observatorio/`, `/iglesias/`, `/login/`, `/registro/`, `/cuenta/`, `/recuperar/`, `/auth/confirmar/`, `/admin/`, `/demo/administracion/` y `/demo/iglesias/`. El dominio está pendiente.

## Primera fase

- INELA aparece primero y UJELAB a su lado en la cabecera y en el pie de página. Las imágenes originales permanecen intactas. El SVG que muestra UJELAB encuadra el emblema entero retirando únicamente el margen transparente del archivo.
- Las partículas responden al cursor y se expanden con un clic en el fondo. En dispositivos táctiles se reduce su cantidad. El movimiento se detiene cuando la portada queda fuera de la vista o la pestaña queda oculta. La preferencia del sistema para reducir movimiento desactiva las animaciones continuas.
- La portada muestra Bolivia con los cuatro departamentos representados en el censo. Las cifras de distritos y departamentos junto al mapa cuentan al entrar en pantalla. El mapa destaca áreas departamentales; las ubicaciones exactas de iglesias se incorporan al directorio al verificarlas.
- La portada presenta las cifras como jóvenes, distritos y departamentos, con una nota discreta de participación y un enlace al Observatorio para consultar su alcance. Los contadores suben al entrar en pantalla, con un inicio escalonado; respetan la preferencia de movimiento reducido y conservan las cifras finales para lectores de pantalla.
- La tarjeta de comunidad comienza con las 816 respuestas nacionales y recorre los 15 distritos cada 6,5 segundos mientras está visible. Permite pausar y seleccionar un distrito manualmente; se detiene con el cursor, el foco, la pestaña oculta y la preferencia de movimiento reducido. Su enlace abre los resultados del ámbito mostrado en el observatorio.
- Misión y visión proceden del artículo 2 del Reglamento UJELAB N.º 02 (2024). Los títulos de portada y las descripciones son propuestas editoriales para revisión institucional.
- La sección de actividades incluye 21 fotografías reales proporcionadas por UJELAB, reunidas en una galería nacional sin atribuir distritos ni fechas no confirmadas.

## Incorporar fotografías

El contenido de la galería está en `src/content/actividades.ts`. Las fotografías de `ujelab-pf/` conservan sus originales locales; la web utiliza copias WebP y miniaturas en `src/assets/actividades/`. Los títulos son editoriales y los textos alternativos describen lo visible, sin identificar personas ni asignar distritos.

La galería incluye una fotografía destacada que avanza cada siete segundos, dos vistas complementarias, selección por miniaturas, álbum completo y visor de toda la ventana. Las flechas del teclado permiten recorrer las fotografías ampliadas y Escape cierra el visor. El avance se pausa fuera de vista, con la pestaña oculta, al interactuar con la fotografía o al abrir el visor. La preferencia de movimiento reducido desactiva la reproducción y las animaciones. Las mismas imágenes funcionan en el HTML sin conexión.

## Datos del observatorio

- Se conservan las 816 respuestas anónimas originales, incluida una respuesta sin distrito y una sin departamento.
- Los 15 distritos corresponden a las etiquetas del censo. Cochabamba se conserva tal como aparece. Su formalización futura se reflejará en el directorio institucional sin reescribir el censo histórico.
- La disposición a servir reúne 749 respuestas con plazo corto, mediano o largo. La disponibilidad para un proyecto concreto debe confirmarse con sus responsables.
- Los 22 campos admiten selección múltiple. Las opciones de un mismo campo se suman y los campos distintos se combinan. La búsqueda general coincide con todos los términos escritos en el conjunto de respuestas.
- Los contadores de cada selector tienen en cuenta los demás filtros. El resultado general, las distribuciones y el mapa usan la selección completa.
- Se incluyen todas las categorías, incluso las minoritarias. Los gráficos muestran las principales y agrupan el resto bajo «Otras respuestas», con un botón para consultar la lista completa. Las tablas permiten buscar y cargar más categorías.
- Cada indicador permite elegir barras, columnas, anillo o circular. Las representaciones mantienen los mismos recuentos y porcentajes, y sus categorías permiten filtrar la consulta. La comparativa distrital ofrece barras y columnas con la base propia de cada distrito.
- La comparación permite elegir distritos y cualquiera de los 22 indicadores. Su selección de distritos define el ámbito de la comparación y conserva los demás filtros. Cada distrito tiene su propia base porcentual.
- Los enlaces conservan filtros, búsqueda, tema, tipo de vista e indicador de comparación. Los enlaces de la versión local requieren disponer de los archivos de revisión en el equipo de destino.
- El CSV se guarda en UTF-8 con punto y coma e incluye todas las categorías de la consulta, sus bases y filtros. La comparación exporta el indicador elegido por distrito.
- La opción de PDF abre la impresión del navegador. El informe usa los filtros activos y todas las secciones del censo. En campos extensos muestra diez categorías y el total de las restantes. La comparación imprime el indicador elegido para cada distrito.
- La presentación ocupa toda la ventana y permite activar la pantalla completa del navegador. Recorre los 22 indicadores con flechas, selector o avance automático de nueve segundos; ofrece cuatro gráficos y vista de datos. Mantiene la consulta activa y admite la comparativa distrital. Las edades, niveles académicos y plazos se ordenan en su secuencia correspondiente. Escape cierra la presentación; en pantalla completa puede salir primero de ese modo.
- Las denominaciones de profesiones, oficios, iglesias y talentos mantienen las variantes de escritura del censo. No se unifican automáticamente especialidades distintas.

## Desarrollo

Next.js, React y TypeScript con exportación estática.

- `npm ci` instala las dependencias.
- `npm run dev` inicia la web de UJELAB en `http://127.0.0.1:3010`.
- `npm run build` valida la configuración pública, genera la web en `out/` y las 21 vistas de revisión en `vista-previa/`.
- `npm run preview` genera las 21 vistas HTML de revisión.
- `npm run check` verifica TypeScript después de la primera compilación.
- `npm run build:web` genera únicamente la web pública en `out/`, como configura Vercel.
- `npm run verificar` comprueba todos los módulos, el censo, los permisos, la compilación y la exportación sin operaciones remotas.
- `npm run test:graficos` verifica 110 distribuciones, la conservación de los totales al agrupar categorías y la geometría de los gráficos circulares.

Los importadores locales utilizan `@oai/artifact-tool` del entorno de Codex y reciben la ruta del Excel como argumento. `tools/censo.mjs` conserva el resumen histórico de la portada en `src/censo.json`. `tools/respuestas.mjs` genera `src/observatorio/respuestas.json` para las consultas combinadas.

El motor funciona en el navegador con diccionarios de categorías y frecuencias de combinaciones anónimas. Las 813 combinaciones mantienen el peso de las 816 respuestas. Este conjunto codificado forma parte de la web y de su HTML local, y permite cruzar todos los campos sin un servidor. Las pantallas y las descargas presentan estadísticas agrupadas. El archivo Excel original permanece sin modificaciones y no se incluye en la web.

La verificación independiente de la fase 2 leyó directamente el XML del Excel y preparó 66 casos con filtros simples, múltiples, búsquedas y resultados vacíos. Sus resultados están conservados en `tools/tests/fixtures/census-reference.json`. `npm run test:censo` contrasta los totales, las 22 distribuciones y los 22 selectores de cada caso sin necesitar el Excel original. Las capturas y pruebas de navegador de las primeras fases permanecen en la carpeta local `pruebas/`.

## Identidad y fuentes

Azul marino, azul institucional, blanco y dorado tomados como referencia del escudo recibido. Montserrat se sirve localmente con licencia SIL Open Font License.

El contenido público aprovecha hasta 1600 píxeles de ancho en escritorio. Iglesias, Talentos, Shop, acceso/cuenta y el panel comparten una escala de texto más legible, con controles de entrada de 16 píxeles. Los filtros, tarjetas y formularios se reorganizan en pantallas pequeñas para conservar la lectura.

- Escudos originales de INELA y UJELAB proporcionados por el usuario.
- Censo físico anónimo de UJELAB, hoja DATOS.
- Reglamento UJELAB N.º 02 (2024), artículos 1 a 3.
- Cartografía del observatorio adaptada de [Natural Earth](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/).
- Fondo del observatorio procedente de [Cordillera Real, Bolivia](https://commons.wikimedia.org/wiki/File:Cordillera_Real,_Bolivia.jpg), LBM1948, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Se aplican encuadre y tono azul mediante CSS y se conserva la licencia de la fotografía.

## Cuentas y administración

La tercera fase incorpora acceso por correo, confirmación y recuperación, edición del perfil, permisos nacionales y distritales, gestión de distritos y presidencias, registro de ediciones futuras e historial de cambios. El distrito declarado por el joven y el ámbito de un permiso administrativo son campos independientes.

Las tablas están definidas en `supabase/migrations/202612150001_ujelab_accounts.sql`. Se verifica el acceso mediante RLS y funciones controladas. El navegador solo recibe la URL y la clave pública del proyecto independiente de UJELAB. El constructor rechaza claves secretas o con rol service_role. La primera cuenta nacional se concede desde SQL Editor a una cuenta confirmada y autorizada, sin promover automáticamente a quien se registre primero.

`ACTIVACION-UJELAB.md` describe la instalación, las direcciones de redirección y la configuración opcional de Google. Este proveedor se muestra disponible únicamente si está activo en el nuevo proyecto. Las pruebas de acceso interceptan las solicitudes y no envían correos ni crean usuarios reales.

La demostración usa cuentas ficticias y almacenamiento local propio. Sus acciones no se conectan a Supabase. Las estadísticas del censo conservan sus 816 respuestas. El registro de ediciones permite preparar borradores; publicar una nueva edición en el observatorio requiere integrar y verificar sus respuestas.

`npm run test:permisos` prueba la migración y las restricciones en PostgreSQL mediante PGlite, con roles separados y llamadas tanto permitidas como denegadas.

## Directorio y mapa de iglesias

La cuarta fase incorpora búsqueda por iglesia, sociedad y municipio; filtros por distrito, departamento y organización; mapa vectorial; fichas con horarios y enlaces para llegar; consultas compartibles y CSV. El directorio público muestra únicamente ubicaciones publicadas y confirmadas de distritos activos. La administración permite crear borradores sin coordenadas, vincular variantes del censo, confirmar ubicaciones, publicar y archivar según el ámbito de cada responsable.

Las 141 referencias de distrito y nombre se conservan como referencias por verificar. No son un conteo de iglesias únicas y no generan puntos ficticios. Las 816 respuestas del censo permanecen intactas. El mapa utiliza geometría local; la capa opcional de calles se carga al activarla y necesita conexión.

[FASE-4-IGLESIAS.md](FASE-4-IGLESIAS.md) contiene los pasos de uso e instalación. El responsable confirmó la ejecución manual de [la consulta completa](supabase/migrations/202612150002_ujelab_churches.sql) en el proyecto independiente de UJELAB. `npm run test:iglesias` verifica las referencias, enlaces, coordenadas y permisos en una base local en memoria. La demostración de iglesias utiliza almacenamiento separado y nunca publica fichas reales.

## UJELAB Shop

UJELAB Shop incluye catálogo, categorías, búsqueda, ordenación, carrito persistente, solicitudes con cuenta, mensaje para WhatsApp y Mis pedidos. La administración nacional gestiona fotografías, precios, existencias y estados de pedidos, pagos y entregas. El precio se calcula en el servidor y las existencias se descuentan al confirmar. La tienda pública comienza vacía; los productos de ejemplo aparecen únicamente en la demostración.

La cabecera usa azul marino y dorado. Su escaparate recorre hasta seis productos publicados cada seis segundos, prioriza los destacados y permite navegar, pausar y abrir la ficha. Se detiene fuera de vista, con la pestaña oculta, al interactuar o al abrir una ficha o el carrito. Con movimiento reducido, la navegación es manual. Si no hay productos, presenta una ilustración institucional. Las tarjetas aparecen al entrar en pantalla y responden al cursor y al foco del teclado.

[FASE-5-UJELAB-SHOP.md](FASE-5-UJELAB-SHOP.md) contiene la guía y [la consulta completa de la fase 5](supabase/migrations/202612150003_ujelab_shop.sql), cuya ejecución manual confirmó el responsable. La recepción se habilita cuando el catálogo esté listo. Sus rutas son `/shop/`, `/shop/pedidos/`, `/demo/shop/` y `/demo/shop/pedidos/`. `npm run test:shop` verifica precios, carrito, WhatsApp, permisos, pedidos y existencias sin acceder al proyecto remoto.

## Red de talentos y profesionales

La sexta fase incorpora perfiles públicos voluntarios, revisión por los responsables y solicitudes de colaboración coordinadas por UJELAB. La búsqueda combina habilidades, distrito, área, profesión/oficio/talento o formación, plazo de servicio, modalidad y disponibilidad. Los celulares se reservan para los responsables nacionales y del distrito correspondiente. Cada participante puede editar y retirar su perfil; retirarlo elimina el celular guardado para coordinación. El censo anónimo permanece separado.

[FASE-6-RED-TALENTOS.md](FASE-6-RED-TALENTOS.md) explica el uso y [la consulta de la fase 6](supabase/migrations/202612150004_ujelab_talents.sql), cuya ejecución manual confirmó el responsable. Las rutas son `/talentos/`, `/talentos/mi-perfil/`, `/talentos/solicitudes/` y sus tres equivalentes bajo `/demo/`. La red real comienza vacía. Los seis perfiles publicados y uno pendiente de revisión aparecen únicamente en la demostración. `npm run test:talentos` verifica los filtros, perfiles, solicitudes y 71 restricciones de acceso en una base local, sin operaciones remotas.

## Cierre técnico

La fase 7 prepara la primera publicación: SEO por página, vista previa de enlaces, icono, robots y sitemap configurables sin presuponer un dominio, página 404, recuperación ante errores, salto de teclado al contenido y espera de red limitada. Las vistas personales y de demostración mantienen noindex. `vercel.json` publica la salida estática; `npm run verificar` ejecuta las pruebas y revisa los archivos que se desplegarán. [FASE-7-CIERRE.md](FASE-7-CIERRE.md) detalla los resultados, las variables de publicación y los pendientes de contenido y activación.

## Fases acordadas

1. Landing institucional.
2. Observatorio público y filtros combinados.
3. Usuarios y administración nacional y distrital.
4. Mapa de iglesias.
5. UJELAB Shop.
6. Red de talentos y profesionales.
7. Cierre técnico y preparación de publicación; funcionalidades adicionales según su definición posterior.

Las fotografías recibidas están integradas en la galería nacional. El dominio propio, las redes sociales y los datos de la directiva se incorporarán cuando se definan sus contenidos.
