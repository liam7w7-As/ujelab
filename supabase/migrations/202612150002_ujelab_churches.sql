-- CONSULTA COMPLETA / UJELAB / Fase 4
-- Ejecutar UNA VEZ después de la fase 3. No agrega coordenadas ni publica iglesias.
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

-- Referencias literales del censo. No representan un conteo de iglesias únicas.
insert into public.ujelab_church_references(reference_key,label,district_slug,departments,types,field_id,source_hash) values
 ('censo-0fc1edf586e7-d0-i12','JJ.MM. ASUNTA QUILLVIRI','altiplano-sud',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],12,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d0-i73','JJ.MM. KERA','altiplano-sud',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],73,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d0-i110','JJ.MM. SAN PEDRO','altiplano-sud',array['La Paz']::text[],array['CONGREGACION DEPENDIENTE']::text[],110,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d1-i14','JJ.MM. BELLA VISTA','alto-beni',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],14,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d1-i95','JJ.MM. PALOS BLANCOS','alto-beni',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],95,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d1-i101','JJ.MM. POPOY','alto-beni',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],101,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d1-i109','JJ.MM. SAN MIGUELL DE HUACHI','alto-beni',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],109,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d2-i25','JJ.MM. BUEN SAMARITANO "COTAPATA"','asunta',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],25,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d2-i28','JJ.MM. CAJONES','asunta',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],28,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d2-i32','JJ.MM. CHAROPLAYA','asunta',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],32,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d2-i56','JJ.MM. FILADLFIA S.J. UJEF','asunta',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],56,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d2-i71','JJ.MM. JHIRE','asunta',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],71,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d2-i89','JJ.MM. NUEVA LUZ "CAJONES"','asunta',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],89,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d3-i101','JJ.MM. POPOY','camacho',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],101,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d4-i1','C.D. FUENTE DE GRACIA Y FE/BET-EL-SS.JJ. G.P.C.','cochabamba',array['Cochabamba']::text[],array['CONGREGACION DEPENDIENTE']::text[],1,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d4-i15','JJ.MM. BET-EL MACHACMARCA - SS.JJ.GPC','cochabamba',array['Cochabamba']::text[],array['JUNTA MENSUAL']::text[],15,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d4-i17','JJ.MM. BETEL MACHAJMARCA - SS. JJ. GPC','cochabamba',array['Cochabamba']::text[],array['JUNTA MENSUAL']::text[],17,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d4-i18','JJ.MM. BETEL MACHAJMARCA-SS. JJ. - GPC','cochabamba',array['Cochabamba']::text[],array['JUNTA MENSUAL']::text[],18,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d4-i19','JJ.MM. BETEL MACHAJMARCA-SS. JJ. GPC','cochabamba',array['Cochabamba']::text[],array['JUNTA MENSUAL']::text[],19,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d4-i20','JJ.MM. BETEL MACHAJMARCA-SS.JJ.GPC','cochabamba',array['Cochabamba']::text[],array['JUNTA MENSUAL']::text[],20,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d4-i22','JJ.MM. BETHEL MACHAJMARCA -SS. JJ. GPC','cochabamba',array['Cochabamba']::text[],array['JUNTA MENSUAL']::text[],22,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d4-i39','JJ.MM. CRISTO EL FUNDAMENTO - SS.JJ. PENIELC.D./ C.D. COLCAPIRHUA-SS.JJ.D. COLCAPIRHUA','cochabamba',array['Cochabamba']::text[],array['JUNTA MENSUAL']::text[],39,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d4-i115','JJ.MM. VIDA PARA TODOS - S.J. JACUB','cochabamba',array['Cochabamba']::text[],array['JUNTA MENSUAL']::text[],115,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d4-i116','JJ.MM. VIDA PARA TODOS - SS.JJ JACUB','cochabamba',array['Cochabamba']::text[],array['JUNTA MENSUAL']::text[],116,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d4-i124','JJ.MM. VISA PARA TODOS - S.J. JACUB','cochabamba',array['Cochabamba']::text[],array['JUNTA MENSUAL']::text[],124,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i3','C.D. MONTE SINAÍ','cordillera',array['La Paz']::text[],array['CONGREGACION DEPENDIENTE']::text[],3,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i4','C.D. PUERTO PEREZ','cordillera',array['La Paz']::text[],array['CONGREGACION DEPENDIENTE']::text[],4,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i13','JJ.MM. BATALLAS - SS.JJ. JPC "JÓVENES PARA CRISTO"','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],13,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i23','JJ.MM. BUEN SAMARITANO - SOCIEDAD DE JOVENES SOJEBS','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],23,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i24','JJ.MM. BUEN SAMARITANO - SS.JJ. SOJEBS','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],24,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i29','JJ.MM. CALASAYA - SS.JJ. TDC "TROPA DE CRISTO"','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],29,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i30','JJ.MM. CALASAYA SS.JJ. TDC TROPAS DE CRISTO','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],30,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i43','JJ.MM. CULLUCACHI - SS.JJ. NUEVA VIDA','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],43,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i44','JJ.MM. CULLUCACHI SS.JJ. NUEVA VIDA','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],44,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i65','JJ.MM. HUAYNA POTOSÍ - SS.JJ. LDC "LIRIOS DE CANAÁN"','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],65,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i66','JJ.MM. HUAYNA POTOSI SS.JJ. LIRIOS DE CANAAN (PALCOCO)','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],66,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i67','JJ.MM. IGACHI - SS.JJJ.MM.ONTE DE SIÓN','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],67,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i68','JJ.MM. IGACHI SS.JJ "MONTE DE SIÓN"','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],68,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i72','JJ.MM. KARHUIZA - SS.JJ. BET-SAN','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],72,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i96','JJ.MM. PANTINI - SS.JJ. SECPA','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],96,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i97','JJ.MM. PANTINI SS.JJ. SECPA','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],97,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i102','JJ.MM. PUCARANI - SS.JJ. SDC "SEGUIDORES DE CRISTO"','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],102,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i105','JJ.MM. RIÓ JORDAN CALACOTO - SS.JJ. NUEVA ESPERANZA','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],105,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i106','JJ.MM. RIO JORDAN CALACOTO SS.JJ. NUEVA ESPERANZA','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL','No tiene']::text[],106,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i122','JJ.MM. VILLA ALICIA SS.JJ. SEMVA','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],122,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d5-i123','JJ.MM. VILLA COHANA - SS.JJJ.MM.ANANTIAL DE VIDA','cordillera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],123,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i5','CD EL BUEN PASTOR/ SS.JJ. ABBA','el-alto',array['La Paz']::text[],array['CONGREGACION DEPENDIENTE']::text[],5,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i6','CD MONTE HOREB','el-alto',array['La Paz']::text[],array['CONGREGACION DEPENDIENTE']::text[],6,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i8','JJ.MM. "CRISTO EL FUNDAMENTO - LAJA" - SS.JJ. "UNIÓN JUVENTUD EVANGÉLICA PENIEL - UJEP"','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],8,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i10','JJ.MM. ARCA DE JESUS- SENKATA SS.JJ. INSPIRACION DE DIOS','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],10,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i21','JJ.MM. BETESDA - SSJJ. ELIEZER','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],21,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i26','JJ.MM. BUEN SAMARITANO / JUVENTUD SIERVOS DE LUZ','el-alto',array['La Paz','Santa Cruz']::text[],array['JUNTA MENSUAL']::text[],26,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i27','JJ.MM. BUEN SAMARITANO/ JUVENTUD SIERVOS DE LUZ','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL','CONGREGACION DEPENDIENTE']::text[],27,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i40','JJ.MM. CRISTO EL FUNDAMENTO "LAJA"-SSJJ. PENIEL','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],40,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i41','JJ.MM. CRISTO EL FUNDAMENTO SS.JJ. PENIEL UJEP','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],41,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i47','JJ.MM. EL INGENIO - SS.JJ. SHALOM','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],47,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i48','JJ.MM. EL INGENIO SS.JJ SHALOM','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],48,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i49','JJ.MM. EL TABERNÁCULO - SOCIEDAD DE JÓVENES REY SALOMÓN','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],49,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i50','JJ.MM. EL TABERNÁCULO -SOCIEDAD DE JÓVENES REY SALOMÓN','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],50,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i51','JJ.MM. EL TABERNACULO SS.JJ.REY SALOMON','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],51,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i52','JJ.MM. EMAUS - SS.JJ. EMAUS','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],52,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i53','JJ.MM. EMAUS - VILLA TUNARI S.J. EMAUS','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],53,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i54','JJ.MM. EMAUS SS.JJ. EMAUS','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL','CONGREGACION DEPENDIENTE']::text[],54,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i56','JJ.MM. FILADLFIA S.J. UJEF','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],56,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i78','JJ.MM. LA MISIONERA- SS. JJ. LA MISIONERA','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],78,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i83','JJ.MM. MONTE DE LOS OLIVOS','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],83,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i84','JJ.MM. NUEVA BELEN SS.JJ. SHADDAI','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],84,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i91','JJ.MM. NUEVO PARAISO - S.J. ELOHIM','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],91,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i92','JJ.MM. NUEVO PARAISO S.J. D.P. ELOHIM','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],92,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i94','JJ.MM. PALESTINA, SS.JJ. ABDIEL','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],94,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i104','JJ.MM. RÍO JORDÁN - SOCIEDAD DE JÓVENES EMBAJADORES DE SIÓN','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],104,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i111','JJ.MM. SINAI - SS.JJ. J.E.S.A.L.','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],111,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i112','JJ.MM. SINAI SS.JJ. JESAL','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],112,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i119','JJ.MM. VIDA Y PAZ CCJA','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],119,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i120','JJ.MM. VIDA Y PAZ SS.JJ.CCJA','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],120,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i121','JJ.MM. VILAQUE - 1 VILAQUE','el-alto',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],121,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d6-i128','SS.JJ.DP MONTE DE SION','el-alto',array['La Paz']::text[],array['CONGREGACION DEPENDIENTE']::text[],128,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d7-i0','C.D. COPAJIRA','frontera',array['La Paz']::text[],array['CONGREGACION DEPENDIENTE']::text[],0,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d7-i2','C.D. JAHUIRA PAMPA','frontera',array['La Paz']::text[],array['CONGREGACION DEPENDIENTE']::text[],2,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d7-i36','JJ.MM. CHONCARCOTA','frontera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],36,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d7-i37','JJ.MM. CHONCARCOTA DE MACHACA','frontera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],37,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d7-i38','JJ.MM. CHONCARCOTA, SS.JJ. DEPENDIENTE','frontera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],38,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d7-i45','JJ.MM. EL BUEN PASTOR - C.D. MANANTIAL DE VIDA','frontera',array['La Paz']::text[],array['CONGREGACION DEPENDIENTE']::text[],45,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d7-i62','JJ.MM. GETSEMANI "SULLCATITI QHONGO"','frontera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],62,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d7-i74','JJ.MM. LA GRAN COMISION - S.J. JEADA','frontera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],74,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d7-i113','JJ.MM. TICUMURUTA','frontera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],113,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d7-i114','JJ.MM. TICUMURUTA, SS.JJ. DEPENDIENTE','frontera',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],114,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i6','CD MONTE HOREB','la-paz',array['La Paz']::text[],array['CONGREGACION DEPENDIENTE']::text[],6,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i27','JJ.MM. BUEN SAMARITANO/ JUVENTUD SIERVOS DE LUZ','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],27,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i42','JJ.MM. CRISTO ES MI SEÑOR - 1 JHESED','la-paz',array['La Paz']::text[],array['CONGREGACION DEPENDIENTE']::text[],42,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i55','JJ.MM. FILADELFIA S.J. UJEF','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],55,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i56','JJ.MM. FILADLFIA S.J. UJEF','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],56,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i57','JJ.MM. FORTALEZA - S.J. SGD','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],57,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i58','JJ.MM. FORTALEZA LA CASADEL ALFARERO','la-paz',array['La Paz']::text[],array['CONGREGACION DEPENDIENTE','JUNTA MENSUAL']::text[],58,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i59','JJ.MM. FORTALEZA S.J. SGD','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],59,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i60','JJ.MM. FORTALEZA- S.J. SGD','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],60,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i61','JJ.MM. GETSEMANI - SS.JJ. J.C.C.','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],61,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i74','JJ.MM. LA GRAN COMISION - S.J. JEADA','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],74,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i75','JJ.MM. LA GRAN COMISION S.J. JEADA','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],75,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i76','JJ.MM. LA GRAN COMISION- S.J. JEADA','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],76,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i77','JJ.MM. LA GRAN COMISIOS -SOCIEDAD JEADE','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],77,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i79','JJ.MM. LAGRAN COMISION - S.J. JEADA','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],79,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i82','JJ.MM. MONTE DE HOREB - S.J. JEVC','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],82,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i86','JJ.MM. NUEVA ESPERANZA - SS.JJ. SOJUNE','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],86,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i87','JJ.MM. NUEVA JERUSALÉN - SOCIEDAD DE JÓVENES UJC.','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],87,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i88','JJ.MM. NUEVA JERUSALEN - SS.JJ. UJC','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],88,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i125','JM PAZ Y BENDICION/SS.JJ. KERUX','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],125,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d8-i126','LA GRAN COMISION DE ACHUMANI SOC JEADA','la-paz',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],126,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d9-i33','JJ.MM. CHIPO CHICO','lago-norte',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],33,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d9-i34','JJ.MM. CHIPO GRANDE','lago-norte',array['La Paz']::text[],array['CONGREGACION DEPENDIENTE']::text[],34,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d10-i9','JJ.MM. ARCA DE DIOS','nor-yungas',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],9,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d10-i46','JJ.MM. EL BUEN SAMARITANO, SS.JJ. EL BUEN SAMARITANO','nor-yungas',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],46,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d10-i103','JJ.MM. REY SALOMON, SS.JJ. REY SALOMON','nor-yungas',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],103,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d11-i31','JJ.MM. CATACORA','pacajes',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],31,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d12-i6','CD MONTE HOREB','peninsula',array['La Paz']::text[],array['CONGREGACION DEPENDIENTE']::text[],6,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d12-i7','CONGREGACIÓN DEPENDIENTE SALMOS DE VIDA - SOCIEDAD DE JÓVENES DEPENDIENTE SALMOS DE VIDA','peninsula',array['La Paz']::text[],array['CONGREGACION DEPENDIENTE']::text[],7,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d12-i10','JJ.MM. ARCA DE JESUS- SENKATA SS.JJ. INSPIRACION DE DIOS','peninsula',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],10,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d12-i11','JJ.MM. ARCA DE NOE "ANAPIA"','peninsula',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],11,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d12-i26','JJ.MM. BUEN SAMARITANO / JUVENTUD SIERVOS DE LUZ','peninsula',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],26,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d12-i27','JJ.MM. BUEN SAMARITANO/ JUVENTUD SIERVOS DE LUZ','peninsula',array['La Paz']::text[],array['CONGREGACION DEPENDIENTE','JUNTA MENSUAL']::text[],27,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d12-i54','JJ.MM. EMAUS SS.JJ. EMAUS','peninsula',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],54,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d12-i78','JJ.MM. LA MISIONERA- SS. JJ. LA MISIONERA','peninsula',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],78,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d12-i90','JJ.MM. NUEVA PALESTINA','peninsula',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],90,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d12-i93','JJ.MM. PALESTINA "HUAYLLANI"','peninsula',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],93,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d12-i98','JJ.MM. PARQUIPUGIO - SS.JJ. JUVENTUD PARA CRISTO','peninsula',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],98,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d12-i99','JJ.MM. PARQUIPUJIO SOCIEDAD DE JÓVENES JPC','peninsula',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],99,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d12-i107','JJ.MM. ROCA FUERTE','peninsula',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],107,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d12-i117','JJ.MM. VIDA Y PAZ','peninsula',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],117,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d12-i118','JJ.MM. VIDA Y PAZ "CUYANPAYA"','peninsula',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],118,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d12-i128','SS.JJ.DP MONTE DE SION','peninsula',array['La Paz']::text[],array['CONGREGACION DEPENDIENTE']::text[],128,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d13-i69','JJ.MM. IGLESIA MISIONERA LOS AMIGOS','santa-cruz',array['Santa Cruz']::text[],array['JUNTA MENSUAL']::text[],69,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d13-i80','JJ.MM. MANANTIAL DE VIDA','santa-cruz',array['Santa Cruz']::text[],array['JUNTA MENSUAL']::text[],80,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d13-i81','JJ.MM. MINISTERIO GENERACION EMERGENTE','santa-cruz',array['Santa Cruz']::text[],array['JUNTA MENSUAL']::text[],81,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d13-i85','JJ.MM. NUEVA CREACION','santa-cruz',array['Santa Cruz']::text[],array['JUNTA MENSUAL']::text[],85,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d15-i16','JJ.MM. BET-SHALOM SAN MARTIN','sud-yungas',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],16,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d15-i35','JJ.MM. CHOJLLA "EL SHADAI"','sud-yungas',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],35,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d15-i63','JJ.MM. HUANCANE','sud-yungas',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],63,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d15-i64','JJ.MM. HUANCANE SS.JJ. EMANUEL','sud-yungas',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],64,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d15-i70','JJ.MM. ILUMAYA','sud-yungas',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],70,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d15-i100','JJ.MM. PICHU','sud-yungas',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],100,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61'),
 ('censo-0fc1edf586e7-d15-i108','JJ.MM. SAN MARTIN SS.JJ. BET-SHALOM','sud-yungas',array['La Paz']::text[],array['JUNTA MENSUAL']::text[],108,'0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61');

commit;

-- Resultado de la instalación: referencias originales y fichas del directorio.
select (select count(*) from public.ujelab_church_references) as referencias_del_censo,
 (select count(*) from public.ujelab_churches) as fichas_de_iglesias;
