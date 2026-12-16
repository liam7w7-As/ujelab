# Fase 7 · Cierre técnico y preparación de publicación

Revisión del 16 de diciembre de 2026. Las seis fases funcionales están implementadas. El responsable confirmó la ejecución manual de las consultas de iglesias, UJELAB Shop y talentos en el proyecto independiente de UJELAB. Esta fase no añade tablas ni requiere otra consulta SQL.

## Qué quedó preparado

- Metadatos por página pública: título, descripción, dirección canónica y vista previa para compartir.
- Imagen de 1200 × 630 con INELA primero y UJELAB al lado, y un icono de UJELAB de 64 × 64. Ambos se generan durante la compilación con las imágenes originales.
- Sitemap con las cinco páginas públicas, cuando se habilita la indexación. Excluye accesos, cuentas, pedidos, perfiles personales, solicitudes, administración y demostraciones.
- Indexación desactivada en la revisión local y los despliegues de vista previa. No se presupone un dominio.
- Página 404 propia y una pantalla para volver a intentar si falla una página.
- Enlace de teclado «Saltar al contenido» en la web y en las 21 vistas HTML.
- Solicitudes de red con un tiempo máximo de espera de 20 segundos hasta recibir la respuesta y un mensaje comprensible. La aplicación no repite por sí sola las operaciones de guardado que agotan ese tiempo; conviene consultar su estado antes de repetirlas.
- Configuración de Vercel para compilar la web pública en out/ sin generar los HTML de revisión en cada despliegue.

## Verificación

Ejecuta desde la carpeta UJELAB:

~~~text
npm run verificar
~~~

El comando detiene la secuencia ante un fallo y ejecuta:

| Comprobación | Alcance |
| --- | --- |
| Permisos de cuentas | 39 comprobaciones PostgreSQL locales. |
| Iglesias | Modelo, 141 referencias y 41 comprobaciones de permisos. |
| UJELAB Shop | Catálogo, carrito, pedidos y 75 comprobaciones de permisos. |
| Talentos | Perfiles, solicitudes y 71 comprobaciones de permisos. |
| Censo | 66 casos de referencia del Excel, con sus 22 distribuciones y filtros. |
| Cierre | Dominio, indexación, metadatos y cancelación de solicitudes de red. |
| Compilación | Web estática y 21 vistas HTML de revisión. |
| Exportación | 21 páginas, enlaces internos, exclusión de páginas privadas del sitemap e imágenes PNG. |

Son **226 comprobaciones de permisos**, además de las pruebas de modelo y censo. Se ejecutan en PostgreSQL local mediante PGlite, sin modificar Supabase remoto. Los casos de referencia del censo se conservan en tools/tests/fixtures/ para que la verificación no dependa de la carpeta de capturas de trabajo.

Se revisaron en el navegador integrado la portada, el menú móvil, acceso y registro sin enviar formularios, páginas personales sin sesión, estados vacíos de Shop y talentos, 404 y el observatorio. El enlace de El Alto conserva **296 de 816 respuestas** tras cargar los filtros. Se comprobó el salto de teclado al contenido y la adaptación a 390 y 320 píxeles. El directorio real y las cuentas necesitan conexión; las demostraciones siguen separadas.

Los archivos originales del censo mantienen estas huellas SHA-256:

- src/censo.json: E4371F6DE69AF2B9E103C13EE84314D5DC210FB1B80B712E351F4DDCE79A5B3C
- src/observatorio/respuestas.json: F07B31CBB24EDB348484256C1691BDB9370A0EF8C9D935518DEBD351BCA4C6CA

## Publicar la primera revisión

1. Usa un proyecto de Vercel exclusivo para esta carpeta UJELAB. El proyecto UJELADEA permanece separado.
2. Conserva las dos variables públicas de Supabase descritas en .env.example, con los valores del proyecto **ynnzzqyhzsyxuhrqfsxv**.
3. Deja **UJELAB_INDEXABLE=false** mientras se revisa el contenido. El archivo vercel.json define el comando npm run build:web y la salida out/.
4. Publica una primera revisión y toma su origen HTTPS real.
5. Configura **NEXT_PUBLIC_UJELAB_SITE_URL** con ese origen, sin rutas, parámetros ni credenciales. Por ejemplo, utiliza la dirección asignada a ese proyecto; no copies un dominio de ejemplo.
6. En Supabase, cambia Site URL por ese origen y añade las direcciones de confirmación y recuperación indicadas en [ACTIVACION-UJELAB.md](ACTIVACION-UJELAB.md), ahora con HTTPS y el origen publicado.
7. Vuelve a desplegar para incorporar la dirección a los metadatos. Comprueba el acceso, las confirmaciones y la recuperación con cuentas controladas por los responsables.
8. Cuando se defina un dominio propio, cambia NEXT_PUBLIC_UJELAB_SITE_URL y las direcciones de Supabase y vuelve a desplegar. Esa decisión puede hacerse después de la primera revisión.

La [configuración de Vercel](https://vercel.com/docs/project-configuration/vercel-json) conserva el comportamiento estático y la respuesta 404. No se añade una redirección general que convierta cualquier dirección desconocida en la portada.

## Habilitar la búsqueda y los enlaces compartidos

La dirección pública y la autorización para indexar son decisiones separadas:

| Variable | Durante revisión | Lanzamiento público |
| --- | --- | --- |
| NEXT_PUBLIC_UJELAB_SITE_URL | Origen HTTPS real, cuando esté disponible. | Origen HTTPS principal confirmado. |
| UJELAB_INDEXABLE | false | true |
| VERCEL_ENV | La proporciona Vercel. | La proporciona Vercel. |

Cuando falta el origen, no se inventan direcciones canónicas ni entradas del sitemap. Intentar habilitar la indexación sin un origen válido hace fallar la compilación. En Vercel Preview siempre se desactiva, aunque la variable compartida diga true.

Con el origen configurado, las cinco páginas públicas incluyen direcciones canónicas y etiquetas de vista previa. La imagen se sirve en /opengraph-image.png. Al habilitar la indexación, /sitemap.xml contiene las cinco páginas y /robots.txt señala su dirección.

Las páginas privadas y demostraciones mantienen noindex. Esta etiqueta y el sitemap organizan la búsqueda; el acceso a los datos sigue protegido por los permisos de Supabase. Después de publicar el dominio principal se podrá dar de alta en Search Console y enviar su sitemap. No se ha verificado un dominio ni enviado solicitudes de indexación en esta fase.

## Pendientes para el lanzamiento

| Pendiente | Situación |
| --- | --- |
| Fotos de actividades | Pendientes de recibir. La galería usa las ilustraciones previstas y admite sustituirlas desde src/content/actividades.ts. |
| Directiva y contactos institucionales | Pendientes de contenido confirmado. No se inventaron nombres, cargos ni enlaces. |
| Productos de Shop | El catálogo real está vacío. La administración nacional debe cargar productos y habilitar pedidos cuando estén listos. |
| Ubicaciones de iglesias | Se mantienen por verificar, como acordamos. No es necesario completarlas todas para una primera revisión. |
| Perfiles de talentos | La red real está vacía. Se completa mediante participación voluntaria y revisión. |
| Cuenta nacional y correo | Falta confirmar su activación y hacer una prueba real controlada. Esta fase no creó cuentas, cambió permisos ni envió correos. |
| Google | El acceso mostró «Google · próximamente» durante la revisión. Es opcional y se activa en el proyecto independiente de UJELAB. |
| Publicación y dominio | Preparados los archivos; no se ha desplegado esta fase ni contratado un dominio. |

Para los registros y la recuperación con correos externos al equipo, revisa el [SMTP de Supabase](https://supabase.com/docs/guides/auth/auth-smtp). Su servicio predeterminado limita los destinatarios al equipo del proyecto. Si ya lo configuraste, corresponde comprobar la entrega con una cuenta controlada, sin compartir sus credenciales.

El siguiente paso operativo es publicar una revisión con indexación desactivada, comprobar el acceso real y completar el contenido institucional.

