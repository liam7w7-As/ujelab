# Fase 6 · Red de talentos y profesionales

La red está implementada y cuenta con una demostración local. **El responsable confirmó la ejecución manual de la consulta de esta fase.** Los pasos de instalación siguientes quedan como referencia para una base nueva; no hay que repetir una instalación ya completada.

## Activar en Supabase

1. Abre el proyecto independiente de UJELAB, **ynnzzqyhzsyxuhrqfsxv**.
2. Entra en **SQL Editor → New query**.
3. Copia **todo** el contenido de [202612150004_ujelab_talents.sql](supabase/migrations/202612150004_ujelab_talents.sql) y ejecútalo una sola vez.
4. Al terminar verás el módulo **Red de talentos**, **0 perfiles** y **0 solicitudes**. No se insertan participantes ficticios.
5. En la plataforma, entra con una cuenta habilitada y abre **Talentos → Sumar mi talento**.
6. Completa el perfil, las autorizaciones y el celular reservado. Pulsa **Enviar a revisión**.
7. Desde **Administración → Red de talentos**, un responsable nacional o del distrito correspondiente revisa y aprueba el perfil.
8. Comprueba que aparezca en la red pública y que su celular solo esté disponible en la gestión de responsables.

Requiere las tablas de cuentas de la fase 3. No vuelvas a ejecutar las consultas anteriores que ya instalaste. Si falta habilitar la primera cuenta nacional o el correo de registros, consulta [ACTIVACION-UJELAB.md](ACTIVACION-UJELAB.md).

La red pública real empieza vacía y se completa con perfiles voluntarios revisados. Las 816 respuestas anónimas del censo permanecen separadas; no se convierten en cuentas ni perfiles.

## Revisar la demostración

- [Directorio de talentos de ejemplo](http://127.0.0.1:3010/demo/talentos/).
- [Mi perfil de ejemplo](http://127.0.0.1:3010/demo/talentos/mi-perfil/).
- [Mis solicitudes de ejemplo](http://127.0.0.1:3010/demo/talentos/solicitudes/).
- [Administración de talentos](http://127.0.0.1:3010/demo/administracion/?seccion=talentos).

La demostración presenta seis perfiles publicados y uno pendiente de revisión, todos ilustrativos. Permite completar un perfil propio de prueba, revisarlo desde la administración y comprobar solicitudes sin escribir en Supabase. **Restablecer ejemplo** devuelve las demostraciones administrativas a sus datos iniciales y elimina las solicitudes de prueba.

Se añadieron seis archivos en las 21 vistas HTML de revisión: Talentos.html, Talentos-demo.html, Mi-talento.html, Mi-talento-demo.html, Solicitudes-talentos.html y Solicitudes-talentos-demo.html. Las cuentas y los datos reales requieren HTTP/HTTPS y conexión. El navegador integrado bloquea file://; la revisión visual se realizó por HTTP.

## Participación voluntaria

Cada cuenta puede tener un perfil, con nombre público —puede ser nombre e inicial—, distrito, profesión/oficio/talento o formación, área de apoyo, presentación, habilidades y disponibilidad. Las habilidades y credenciales son declaradas por el participante. La revisión comprueba el contenido y las autorizaciones; no acredita títulos profesionales.

Las autorizaciones para publicación y contacto son independientes. El formulario permite guardar un borrador y exige ambas autorizaciones para enviarlo a revisión. Sin autorización de contacto no se guarda el celular.

| Disponibilidad | Qué comunica |
| --- | --- |
| Apoyos puntuales | Campañas, jornadas o actividades de corta duración. |
| Proyectos por temporada | Acompañamiento durante una temporada. |
| Servicio continuo | Servicio sostenido que se acuerda con el equipo. |

Se pueden elegir varios plazos y modalidad presencial, a distancia o ambas. La disponibilidad concreta se confirma al coordinar cada actividad.

## Directorio público y filtros

La búsqueda combina nombre, profesión, presentación y habilidades; admite palabras sin tildes y exige coincidir con todos los términos escritos. Se combina con distrito, área de apoyo, tipo de aporte, plazo, modalidad y disponibilidad para nuevas solicitudes.

Los enlaces conservan los filtros y pueden abrir una ficha concreta. **Compartir** muestra una dirección que se puede copiar manualmente; también intenta copiarla si el navegador lo permite. Las fichas muestran iniciales y los datos autorizados, con un botón para solicitar colaboración.

La red solo muestra perfiles publicados y autorizados, de cuentas habilitadas y distritos activos. Pausar nuevas solicitudes conserva el perfil público y evita recibir otras propuestas.

## Perfil y revisión

| Acción | Resultado |
| --- | --- |
| Guardar borrador | Conserva los datos y oculta el perfil público, si estaba publicado. |
| Enviar a revisión | Deja el perfil pendiente; el responsable puede aprobarlo o solicitar cambios. |
| Aprobar | Publica el perfil si mantiene las autorizaciones y los requisitos. |
| Solicitar cambios | Muestra al participante el mensaje del responsable y permite reenviarlo. |
| Ocultar un perfil publicado | Lo retira de la red con un motivo para el participante. |
| Retirar mi perfil | Oculta inmediatamente el perfil y borra el celular guardado para coordinación. |

Cualquier edición vuelve a requerir revisión para mostrarse. Ni un administrador ni otro participante pueden crear o editar un perfil en nombre de una cuenta ajena. Los responsables sí pueden revisar el contenido, pedir cambios y ocultar publicaciones de su ámbito. La cuenta titular conserva la creación y edición de sus propios datos.

## Solicitar colaboración

1. El visitante explora la red y abre una ficha.
2. Para enviar una solicitud real, inicia sesión con una cuenta habilitada.
3. Describe la actividad y el apoyo requerido; aporta nombre y celular de contacto y autoriza su uso para esa coordinación.
4. La propuesta llega a los responsables nacionales y del distrito del perfil.
5. El responsable conversa con ambas partes y registra el avance.
6. El interesado consulta la respuesta en **Mis solicitudes**, también accesible desde su cuenta.

El celular del participante no se entrega automáticamente al solicitante. Los contactos están en tablas privadas; la ficha pública no devuelve teléfonos, identificadores de cuenta ni notas de revisión. El participante del perfil tampoco recibe automáticamente los datos privados de quienes solicitan apoyo: el acercamiento es mediante los responsables.

| Estado actual | Siguiente paso |
| --- | --- |
| Por atender | En coordinación, no disponible o cancelada. |
| En coordinación | Apoyo acordado, no disponible o cancelada. |
| Apoyo acordado | Finalizada o cancelada. |
| Finalizada, no disponible o cancelada | Se conserva el registro sin reabrirlo. |

El solicitante puede cancelar una propuesta pendiente de atención. Los responsables actualizan los estados y una respuesta visible para él; el panel recuerda evitar datos privados del participante en esa respuesta.

Se permite una solicitud abierta por cuenta y perfil, con hasta cinco abiertas por cuenta. Los reintentos conservan una clave para evitar duplicados. La actualización de perfiles, revisiones y solicitudes comprueba su versión para no sobrescribir cambios de otra pantalla.

Los enlaces de WhatsApp del panel abren una conversación para coordinación manual. La plataforma no envía mensajes ni correos de colaboración automáticamente.

## Administración y permisos

- La administración nacional revisa perfiles y solicitudes de todos los distritos.
- La administración distrital trabaja únicamente con los perfiles de su distrito y las solicitudes dirigidas a esos perfiles.
- Los participantes consultan y editan su propio perfil y consultan sus propias solicitudes.
- El CSV de perfiles incluye los resultados filtrados y excluye celulares.
- El historial nacional registra cambios del módulo. Su auditoría excluye celulares y claves internas de solicitudes.
- Los permisos se comprueban en PostgreSQL mediante RLS y funciones controladas; las restricciones no dependen de ocultar botones.

## Verificación local

La compilación estática genera las rutas públicas, personales y de demostración y las 21 vistas HTML. Se revisaron escritorio y pantallas de 390 y 320 píxeles en el navegador integrado.

La prueba de interfaz recorrió filtros combinados y resultados vacíos, enlaces para compartir, fichas sin celular público, solicitudes y respuestas, ámbito distrital, borrador, envío a revisión, aprobación y retiro con eliminación del contacto. Los datos de prueba se restablecieron después.

**npm run test:talentos** comprueba el modelo y los flujos de demostración y ejecuta **71 comprobaciones de permisos** en PostgreSQL local mediante PGlite. Instala juntas las cuatro migraciones y verifica que sigan existiendo las 816 respuestas del censo y las 141 referencias de iglesias. Incluye lecturas anónimas, contactos, roles, ámbitos, autorizaciones, publicación, retiro, concurrencia optimista, duplicados y estados.

Las pruebas y la compilación no ejecutan consultas en Supabase remoto.

