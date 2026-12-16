-- UJELAB / Fase 4. Ejecutar únicamente en su proyecto independiente.
-- El archivo completo de instalación se genera en migrations/202612150002_ujelab_churches.sql.
begin;
do $$begin
 if to_regclass('public.ujelab_access') is null then
  raise exception 'Instala primero la fase 3 de UJELAB.';
 end if;
end;$$;

create table public.ujelab_churches(
 id uuid primary key default gen_random_uuid(),
 district_id uuid not null references public.ujelab_districts(id),
 name text not null check(char_length(btrim(name)) between 2 and 160),
 society_name text not null default '' check(char_length(society_name)<=160),
 kind text not null default 'pending' check(kind in ('pending','junta_mensual','congregacion','otro')),
 department text not null default '' check(department in ('','Beni','Chuquisaca','Cochabamba','La Paz','Oruro','Pando','Potosí','Santa Cruz','Tarija')),
 municipality text not null default '' check(char_length(municipality)<=120),
 address text not null default '' check(char_length(address)<=500),
 schedule text not null default '' check(char_length(schedule)<=1000),
 description text not null default '' check(char_length(description)<=2000),
 latitude double precision check(latitude between -24 and -9),
 longitude double precision check(longitude between -70.5 and -57),
 maps_url text not null default '' check(char_length(maps_url)<=2048 and (
  maps_url='' or maps_url ~ '^https://((www[.])?google[.]com([.]bo)?/maps([/?#]|$)|maps[.]google[.]com/|maps[.]app[.]goo[.]gl/|goo[.]gl/maps/)')),
 location_verified boolean not null default false,
 status text not null default 'draft' check(status in ('draft','published','archived')),
 reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check((latitude is null)=(longitude is null)),
 check(not location_verified or (latitude is not null and longitude is not null)),
 check(status<>'published' or (location_verified and latitude is not null and longitude is not null and char_length(department)>0))
);
create unique index ujelab_church_identity on public.ujelab_churches(district_id,lower(btrim(name)),lower(btrim(municipality)));
create index ujelab_church_district_status on public.ujelab_churches(district_id,status);
create table public.ujelab_church_references(
 reference_key text primary key,
 label text not null,
 district_slug text not null references public.ujelab_districts(slug),
 departments text[] not null,
 types text[] not null,
 field_id integer not null check(field_id>=0),
 source_hash text not null check(source_hash ~ '^[0-9a-f]{64}$')
);
create table public.ujelab_church_sources(
 id uuid primary key default gen_random_uuid(),
 reference_key text not null unique references public.ujelab_church_references(reference_key),
 church_id uuid not null references public.ujelab_churches(id) on delete cascade
);
create index ujelab_church_source_target on public.ujelab_church_sources(church_id);
alter table public.ujelab_churches enable row level security;
alter table public.ujelab_church_references enable row level security;
alter table public.ujelab_church_sources enable row level security;
revoke all on public.ujelab_churches,public.ujelab_church_references,public.ujelab_church_sources from public,anon,authenticated;

grant select(id,district_id,name,society_name,kind,department,municipality,address,schedule,description,
 latitude,longitude,maps_url,location_verified,status,reviewed_at,created_at,updated_at) on public.ujelab_churches to anon,authenticated;
grant select on public.ujelab_church_references,public.ujelab_church_sources to anon,authenticated;
create policy ujelab_church_public on public.ujelab_churches for select to anon
 using(status='published' and location_verified and exists(select 1 from public.ujelab_districts d where d.id=district_id and d.status='active'));
create policy ujelab_church_authenticated on public.ujelab_churches for select to authenticated
 using((status='published' and location_verified and exists(select 1 from public.ujelab_districts d where d.id=district_id and d.status='active'))
 or (select ujelab_private.national()) or district_id=(select ujelab_private.scope()));
create policy ujelab_church_references_read on public.ujelab_church_references for select to anon,authenticated using(true);
create policy ujelab_church_sources_read on public.ujelab_church_sources for select to anon,authenticated
 using(exists(select 1 from public.ujelab_churches c where c.id=church_id));

create view public.ujelab_public_churches with(security_invoker=true) as
 select c.id,c.district_id,d.name as district_name,d.slug as district_slug,
 c.name,c.society_name,c.kind,c.department,c.municipality,c.address,c.schedule,c.description,
 c.latitude,c.longitude,c.maps_url,c.location_verified,c.status,c.reviewed_at,c.created_at,c.updated_at,
 array(select s.reference_key from public.ujelab_church_sources s where s.church_id=c.id order by s.reference_key) as reference_keys
 from public.ujelab_churches c join public.ujelab_districts d on d.id=c.district_id
 where c.status='published' and c.location_verified and d.status='active';
revoke all on public.ujelab_public_churches from public,anon,authenticated;
grant select on public.ujelab_public_churches to anon,authenticated;

create function public.ujelab_save_church(p_record jsonb,p_reference_keys text[] default '{}')
returns public.ujelab_churches language plpgsql security definer set search_path=''
as $$
declare
 old_row public.ujelab_churches; result public.ujelab_churches;
 target_id uuid; target_district uuid; district_slug_value text; district_status text;
 requested_id uuid; requested_status text; requested_verified boolean; lat double precision; lng double precision;
 keys text[]; is_national boolean;
begin
 is_national:=ujelab_private.national();
 if not is_national and ujelab_private.scope() is null then
  raise exception 'Tu cuenta no tiene permiso para gestionar iglesias.' using errcode='42501';
 end if;
 if jsonb_typeof(p_record) is distinct from 'object' then raise exception 'La ficha no es válida.';end if;
 requested_id:=nullif(p_record->>'id','')::uuid;
 target_id:=coalesce(requested_id,gen_random_uuid());
 target_district:=(p_record->>'district_id')::uuid;
 if requested_id is not null then
  select * into old_row from public.ujelab_churches where id=requested_id for update;
  if not found then raise exception 'No se encontró la iglesia.';end if;
  if not is_national and old_row.district_id is distinct from ujelab_private.scope() then
   raise exception 'Solo puedes gestionar las iglesias de tu distrito.' using errcode='42501';
  end if;
 end if;
 if not is_national and target_district is distinct from ujelab_private.scope() then
  raise exception 'Solo puedes gestionar las iglesias de tu distrito.' using errcode='42501';
 end if;
 select slug,status into district_slug_value,district_status from public.ujelab_districts where id=target_district;
 if not found then raise exception 'Selecciona un distrito disponible.';end if;
 requested_status:=coalesce(p_record->>'status','draft');
 requested_verified:=coalesce((p_record->>'location_verified')::boolean,false);
 lat:=nullif(p_record->>'latitude','')::double precision;
 lng:=nullif(p_record->>'longitude','')::double precision;
 if (lat is null)<>(lng is null) then raise exception 'Completa ambas coordenadas o déjalas pendientes.';end if;
 if lat is not null and not(lat between -24 and -9 and lng between -70.5 and -57) then
  raise exception 'Las coordenadas deben corresponder al área de Bolivia.';
 end if;
 if requested_verified and lat is null then raise exception 'Completa las coordenadas antes de confirmar el punto.';end if;
 if requested_status='published' then
  if district_status<>'active' then raise exception 'Activa el distrito antes de publicar sus iglesias.';end if;
  if not requested_verified or lat is null or coalesce(p_record->>'department','')='' then
   raise exception 'Para publicar, completa el departamento y confirma las coordenadas de la iglesia.';
  end if;
 end if;
 if cardinality(coalesce(p_reference_keys,'{}'))>100 then raise exception 'Selecciona un máximo de 100 referencias por ficha.';end if;
 select coalesce(array_agg(distinct key order by key),'{}'::text[]) into keys from unnest(coalesce(p_reference_keys,'{}'::text[])) key;
 if exists(select 1 from unnest(keys) k where k is null) or
   (select count(*) from public.ujelab_church_references where reference_key=any(keys))<>cardinality(keys)
 then raise exception 'Una referencia del censo no es válida.';end if;
 if exists(select 1 from public.ujelab_church_references where reference_key=any(keys) and district_slug<>district_slug_value)
 then raise exception 'Las referencias deben corresponder al distrito de la ficha.';end if;
 -- Bloqueo en orden estable para impedir que dos fichas reclamen la misma referencia.
 perform reference_key from public.ujelab_church_references where reference_key=any(keys) order by reference_key for update;
 if exists(select 1 from public.ujelab_church_sources where reference_key=any(keys) and church_id<>target_id)
 then raise exception 'Esta referencia ya está vinculada a otra iglesia. Abre su ficha para corregirla.';end if;
 if requested_id is null then
  insert into public.ujelab_churches(id,district_id,name,society_name,kind,department,municipality,address,schedule,description,
   latitude,longitude,maps_url,location_verified,status,reviewed_at,reviewed_by)
  values(target_id,target_district,btrim(p_record->>'name'),btrim(coalesce(p_record->>'society_name','')),
   coalesce(p_record->>'kind','pending'),coalesce(p_record->>'department',''),btrim(coalesce(p_record->>'municipality','')),
   btrim(coalesce(p_record->>'address','')),btrim(coalesce(p_record->>'schedule','')),btrim(coalesce(p_record->>'description','')),
   lat,lng,btrim(coalesce(p_record->>'maps_url','')),requested_verified,requested_status,
   case when requested_verified then now() end,case when requested_verified then auth.uid() end)
  returning * into result;
 else
  update public.ujelab_churches set
   district_id=target_district,name=btrim(p_record->>'name'),society_name=btrim(coalesce(p_record->>'society_name','')),
   kind=coalesce(p_record->>'kind','pending'),department=coalesce(p_record->>'department',''),
   municipality=btrim(coalesce(p_record->>'municipality','')),address=btrim(coalesce(p_record->>'address','')),
   schedule=btrim(coalesce(p_record->>'schedule','')),description=btrim(coalesce(p_record->>'description','')),
   latitude=lat,longitude=lng,maps_url=btrim(coalesce(p_record->>'maps_url','')),location_verified=requested_verified,status=requested_status,
   reviewed_at=case when not requested_verified then null
    when old_row.latitude is not distinct from lat and old_row.longitude is not distinct from lng and old_row.location_verified
     and old_row.name is not distinct from p_record->>'name' and old_row.address is not distinct from coalesce(p_record->>'address','')
    then old_row.reviewed_at else now() end,
   reviewed_by=case when not requested_verified then null
    when old_row.latitude is not distinct from lat and old_row.longitude is not distinct from lng and old_row.location_verified
     and old_row.name is not distinct from p_record->>'name' and old_row.address is not distinct from coalesce(p_record->>'address','')
    then old_row.reviewed_by else auth.uid() end,
   updated_at=now()
   where id=requested_id returning * into result;
 end if;
 delete from public.ujelab_church_sources where church_id=target_id and not(reference_key=any(keys));
 insert into public.ujelab_church_sources(reference_key,church_id)
 select key,target_id from unnest(keys) key on conflict(reference_key) do nothing;
 return result;
end;$$;
revoke execute on function public.ujelab_save_church(jsonb,text[]) from public,anon;
grant execute on function public.ujelab_save_church(jsonb,text[]) to authenticated;
create trigger ujelab_churches_audit after insert or update or delete on public.ujelab_churches for each row execute function ujelab_private.audit_change();
create trigger ujelab_church_sources_audit after insert or update or delete on public.ujelab_church_sources for each row execute function ujelab_private.audit_change();
