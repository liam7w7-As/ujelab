# Fase 4 · Directorio y mapa de iglesias

El responsable confirmó la ejecución manual de la consulta de esta fase en el proyecto independiente de UJELAB. Las instrucciones de instalación siguientes se conservan como referencia para una base nueva; no hay que repetir la consulta en el proyecto ya configurado.

## 1. Instalar la consulta

1. Abre el proyecto de UJELAB, referencia **ynnzzqyhzsyxuhrqfsxv**, en tu cuenta de Supabase.
2. Entra en **SQL Editor → New query**.
3. Abre [202612150002_ujelab_churches.sql](supabase/migrations/202612150002_ujelab_churches.sql), copia todo su contenido y pégalo en esa consulta.
4. Ejecuta **Run** una sola vez. La fase 3 debe estar instalada previamente.
5. Al terminar, la consulta muestra **141 referencias del censo** y **0 fichas de iglesias**, si aún no se han creado fichas. No se publican ubicaciones ni se crean usuarios.
6. Actualiza la página de administración de UJELAB y entra en **Iglesias y ubicaciones**.

No ejecutes otra vez la migración de cuentas de la fase 3. La habilitación de la primera cuenta nacional y el envío de correos conservan los pasos pendientes de [ACTIVACION-UJELAB.md](ACTIVACION-UJELAB.md).

La consulta completa incluye tablas, restricciones, permisos, vista pública, función de guardado, auditoría y referencias originales, dentro de una transacción. Los archivos `churches.schema.sql` y `church-references.seed.sql` son partes de desarrollo; utiliza el archivo completo enlazado arriba.

## 2. Qué se puede revisar ahora

- [Directorio público local](http://127.0.0.1:3010/iglesias/).
- [Administración de demostración](http://127.0.0.1:3010/demo/administracion/?seccion=iglesias).
- [Directorio de demostración](http://127.0.0.1:3010/demo/iglesias/).
- Vistas sin servidor: [Iglesias.html](vista-previa/Iglesias.html), [Administracion-demo.html](vista-previa/Administracion-demo.html?seccion=iglesias) e [Iglesias-demo.html](vista-previa/Iglesias-demo.html).

La demostración conserva los cambios solo en ese navegador. Sus ubicaciones son de prueba y aparecen identificadas como demostración. **Restablecer ejemplo** borra esos cambios de prueba y recupera los datos iniciales. Las pruebas de esta fase terminaron con la demostración restablecida: no quedan iglesias ni puntos inventados.

Antes de instalar el SQL, la página pública permite consultar las referencias del censo y el mapa de Bolivia. El número de ubicaciones verificadas se muestra como pendiente. El módulo administrativo indica que falta activar las tablas.

## 3. Completar una iglesia

1. Busca la referencia por nombre o distrito y pulsa **Completar**, o crea una ficha con **Nueva iglesia**.
2. Confirma el nombre de la iglesia. Coloca el nombre de su sociedad de jóvenes en el campo separado.
3. Completa el distrito, la organización, el departamento y los datos de dirección y horarios que hayan confirmado sus responsables.
4. Si varias variantes del censo corresponden a esa iglesia, selecciónalas en **Referencias del censo**. El texto original del censo permanece intacto. Una referencia solo puede asociarse a una ficha.
5. Mientras falte la ubicación, guarda como **Borrador**.
6. Con las coordenadas reales, completa latitud y longitud o utiliza un enlace de Google Maps que contenga el punto. Los enlaces cortos o que solo contienen el centro de la vista necesitan completar las coordenadas manualmente. El editor no solicita la ubicación personal del administrador.
7. Revisa el punto, marca **Confirmo que este punto corresponde a la iglesia** y selecciona **Publicado**. La publicación exige departamento, coordenadas válidas, confirmación y un distrito activo.

También puedes elegir un punto directamente en el mapa del editor; esta acción requiere confirmarlo después. Cambiar los datos de ubicación quita la confirmación previa. Guarda una ficha publicada como borrador o archivada para retirarla del directorio público. No hay borrado definitivo desde el panel.

**Descargar pendientes** genera un CSV para recopilar la información con los responsables distritales. Es una plantilla de trabajo; no se incluye un importador automático en esta fase.

## 4. Censo y directorio

Se extrajeron **141 referencias literales de distrito + nombre declarado**, que contienen 128 textos distintos. No equivalen a 141 iglesias únicas: algunas formas de escritura se repiten o incluyen una sociedad juvenil. Las referencias sin un nombre de iglesia utilizable no generan una ficha ficticia.

Se mantienen los departamentos y tipos declarados, incluso cuando hay diferencias entre respuestas. El administrador verifica la identidad institucional y asocia las referencias que correspondan. El enlace de una referencia al observatorio aplica exactamente su distrito y su categoría original.

El censo conserva **816 respuestas anónimas**. Las cuentas registradas, las fichas de iglesias y el censo histórico son conjuntos separados. Cochabamba mantiene su etiqueta histórica en el censo y su estado previsto en el directorio institucional.

El identificador técnico `slug` de un distrito con referencias históricas debe conservarse: está vinculado por integridad referencial. Su nombre visible, descripción, presidencia y estado sí pueden actualizarse. Los distritos nuevos pueden agregarse desde el panel nacional sin alterar el censo existente.

## 5. Permisos

- Los visitantes ven fichas publicadas, con ubicación confirmada y pertenecientes a un distrito activo.
- Un administrador distrital gestiona fichas y referencias de su ámbito.
- La administración nacional gestiona todos los distritos.
- Los borradores y fichas archivadas quedan restringidos al ámbito autorizado.
- La base valida el ámbito anterior y el nuevo al modificar una ficha, y rechaza trasladar una iglesia ajena al distrito propio.
- Los cambios en fichas y asociaciones quedan registrados en el historial nacional.
- El navegador utiliza la clave pública. Los permisos se comprueban en PostgreSQL mediante RLS y una función de guardado controlada.

## 6. Mapa, enlaces y conexión

El mapa inicial utiliza la geometría local de los nueve departamentos adaptada de [Natural Earth](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/), con [Leaflet](https://leafletjs.com/reference-1.9.4.html). Permite acercar, alejar, seleccionar departamentos y consultar puntos confirmados.

**Calles** carga cartografía de OpenStreetMap solo cuando la persona activa esa opción en la versión web. Usa conexión y mantiene la atribución visible según la [política de teselas](https://operations.osmfoundation.org/policies/tiles/). No se descargan calles para uso sin conexión ni se precargan por distritos. La revisión automática usa exclusivamente la geometría local.

Las fichas publicadas incluyen **Cómo llegar** y **Abrir Google Maps**, con sus coordenadas confirmadas. Estos [enlaces de Google Maps](https://developers.google.com/maps/documentation/urls/get-started) no necesitan una clave de API. La disponibilidad de esas páginas depende del servicio y de la conexión del dispositivo.

Las vistas HTML conservan el mapa vectorial y las referencias locales. Las calles y los datos reales de Supabase requieren la versión web y conexión. El directorio de demostración también funciona en los HTML con su almacenamiento local independiente.

## 7. Validación

- `npm run check`: TypeScript.
- `npm run build`: exportación web y once vistas HTML.
- `npm run test:permisos`: 39 comprobaciones de cuentas y permisos de la fase 3.
- `npm run test:iglesias`: fuentes originales, enlaces de todas las referencias, filtros, geometría, CSV y enlaces de coordenadas; además, 41 comprobaciones de permisos y publicación en PostgreSQL/PGlite.
- Revisión en el navegador integrado: búsqueda, resultados vacíos, agrupación de tres referencias en una ficha, borrador sin punto, bloqueo de publicación incompleta, publicación de ejemplo, persistencia, alcance distrital, historial, descarga y diseño de 390 y 320 píxeles.

Las once vistas HTML se generaron correctamente. Su apertura visual por `file://` no pudo verificarse en esta sesión porque el navegador integrado bloquea ese protocolo; la revisión visual se realizó sobre la web local por HTTP.

Las pruebas PostgreSQL se ejecutan en memoria. No acceden al proyecto remoto.
