-- Ejecutar manualmente en el SQL Editor del proyecto Supabase de UJELAB.
-- Registra el distrito para cuentas y directorios; no añade respuestas al censo.
-- Se puede repetir sin duplicar el distrito ni cambiar un registro ya existente.
begin;

insert into public.ujelab_districts (name, slug, status, description)
values (
  'Caranavi',
  'caranavi',
  'active',
  'Distrito de UJELAB. No remitió información para la edición del censo 2026; sus indicadores están pendientes.'
)
on conflict (slug) do nothing;

commit;

select name, slug, status
from public.ujelab_districts
where slug = 'caranavi';
