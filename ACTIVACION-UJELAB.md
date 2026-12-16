# Activación de cuentas y administración

Las observaciones de configuración y de la primera cuenta que siguen corresponden a la revisión del 15 de diciembre de 2026. En el cierre del día 16 se comprobó la interfaz pública; no se accedió a la consola de Supabase ni se enviaron correos para actualizar esas observaciones. El responsable confirmó la ejecución manual de las consultas de iglesias, Shop y talentos. La publicación y sus direcciones se describen en [FASE-7-CIERRE.md](FASE-7-CIERRE.md).

La web utiliza exclusivamente el proyecto independiente de UJELAB, referencia `ynnzzqyhzsyxuhrqfsxv`. La URL y la clave pública están en `.env.local`. Nunca se usa una clave secreta en el navegador.

## 1. Tablas instaladas

La migración se instaló correctamente el 15 de diciembre de 2026 en el proyecto independiente de UJELAB. Se verificaron los 15 distritos públicos y el rechazo del acceso anónimo a perfiles, permisos e historial.

Conserva [202612150001_ujelab_accounts.sql](supabase/migrations/202612150001_ujelab_accounts.sql) como referencia. Ya está aplicado y no debe ejecutarse de nuevo en este proyecto. La consulta también se guardó en su SQL Editor. En una base nueva, debe instalarse una sola vez.

Crea perfiles de participante para las cuentas que pudieran existir. Ninguna cuenta recibe administración automáticamente.

## 2. Direcciones locales configuradas

Se guardó Site URL como `http://127.0.0.1:3010` en Authentication → URL Configuration, junto con estas tres direcciones permitidas. El servidor local se inicia con `npm run dev`.

El registro está en `http://127.0.0.1:3010/registro/` y el acceso en `http://127.0.0.1:3010/login/`.

- `http://127.0.0.1:3010/auth/confirmar/`
- `http://127.0.0.1:3010/recuperar/`
- `http://127.0.0.1:3010/recuperar/?modo=cambiar`

Cuando se publique la web, cambia Site URL por su dirección real y añade las mismas rutas con ese dominio. El dominio definitivo sigue pendiente. Si utilizas otro puerto o localhost, registra exactamente ese origen y puerto.

La confirmación por correo está prevista en el flujo. Abre el enlace en el mismo navegador donde creaste la cuenta, porque el acceso utiliza PKCE. Las pruebas automáticas interceptan estas solicitudes y no envían correos.

### Envío de correo pendiente

El proyecto todavía usa el servicio de correo predeterminado de Supabase. Este servicio solo envía a las direcciones del equipo del proyecto. Para que los jóvenes puedan registrarse y recuperar su contraseña con sus propios correos, hay que configurar un servicio SMTP en Authentication → Emails → SMTP Settings. Su proveedor y credenciales no se han definido en esta sesión. Mantener la confirmación de correo activada forma parte del flujo previsto.

La [documentación de Supabase sobre SMTP](https://supabase.com/docs/guides/auth/auth-smtp) detalla esta restricción y la configuración. Las credenciales se introducen en la consola del proveedor y en Supabase; no se incluyen en la web.

## 3. Habilitar la primera cuenta nacional

La dirección autorizada para la primera cuenta nacional es **ujelab@2027.com**. Al revisar Authentication → Users todavía no había usuarios en el proyecto. La cuenta no se ha creado y no se ha asignado ningún permiso nacional.

Una vez configurado el envío, registra esa cuenta desde la web y confirma el correo. Después ejecuta [01_primer_administrador.sql](supabase/01_primer_administrador.sql) desde SQL Editor. La consulta ya contiene la dirección autorizada.

Para una prueba inicial administrada desde Supabase también se puede crear únicamente esta cuenta en Authentication → Users → Add user → Create user, con una contraseña elegida por su responsable y la cuenta confirmada desde la consola. Esta vía no habilita el envío de correos del registro público. No utiliza Invite user ni envía invitaciones a otras personas.

La consulta exige una cuenta existente y confirmada. Después vuelve a abrir `/admin/`. Desde el panel nacional ya puedes conceder permisos a las demás cuentas registradas.

Los permisos administrativos se guardan por separado del distrito que cada joven declara en su perfil. Asignar una presidencia en el directorio no concede permisos automáticamente. Debe permanecer al menos una cuenta nacional habilitada.

## 4. Google, cuando se configure

En este proyecto Google estaba desactivado al comprobar su configuración. El botón se habilita cuando el proveedor esté activo y las tablas estén instaladas.

Si se incorpora Google, configura el proveedor del proyecto independiente de UJELAB en Authentication → Sign In / Providers → Google. El callback OAuth de este proyecto es `https://ynnzzqyhzsyxuhrqfsxv.supabase.co/auth/v1/callback`. Regístralo también en el cliente OAuth correspondiente de Google y completa allí su información de marca. Introduce los secretos solo en las consolas de los proveedores.

## Alcance de esta fase

- Acceso por correo y contraseña, confirmación, recuperación y perfil personal.
- Administración nacional con distritos, presidencias, cuentas, permisos e historial.
- Administración distrital limitada a su ficha y a los perfiles de su ámbito.
- Suspensión de permisos y protección de la última cuenta nacional.
- Registro de ediciones futuras como borrador o archivadas. Incorporar sus estadísticas al observatorio requiere verificar e integrar el nuevo censo.
- Cochabamba figura como previsto en el directorio. Se conserva su etiqueta original en el censo.
- Las cuentas nuevas y las 816 respuestas anónimas son conjuntos independientes.

La demostración en `/demo/administracion/` o `vista-previa/Administracion-demo.html` usa personas ficticias y cambios guardados en el navegador. No requiere Supabase y no modifica datos reales. Las cuentas requieren abrir la versión web por HTTP o HTTPS.

## Verificación

`node supabase/tests/permissions.mjs` ejecuta la migración contra PostgreSQL mediante PGlite y comprueba permisos, separación distrital, altas, suspensión, auditoría y protección del censo. No modifica el proyecto remoto.

Referencias oficiales de [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [perfiles de usuario](https://supabase.com/docs/guides/auth/managing-user-data) y [PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow).
