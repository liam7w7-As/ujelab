-- UJELAB. Ejecutar una sola vez en el proyecto independiente de la nacional.
begin;
create schema if not exists ujelab_private;
revoke all on schema ujelab_private from public,anon;
grant usage on schema ujelab_private to authenticated;

create table public.ujelab_districts (
 id uuid primary key default gen_random_uuid(),
 name text not null check(char_length(btrim(name)) between 2 and 100),
 slug text not null unique check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 department text check(char_length(department)<=80),
 description text not null default '' check(char_length(description)<=2000),
 status text not null default 'active' check(status in ('active','planned','archived')),
 president_id uuid,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.ujelab_profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null check(char_length(btrim(full_name)) between 2 and 120),
 district_id uuid references public.ujelab_districts(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.ujelab_districts add constraint ujelab_district_president_fk
 foreign key(president_id) references public.ujelab_profiles(id) on delete set null;
create table public.ujelab_access (
 user_id uuid primary key references public.ujelab_profiles(id) on delete cascade,
 role text not null default 'member' check(role in ('member','district_admin','national_admin')),
 district_id uuid references public.ujelab_districts(id),
 enabled boolean not null default true,
 updated_at timestamptz not null default now(),
 check((role='district_admin' and district_id is not null) or (role<>'district_admin' and district_id is null))
);
create table public.ujelab_census_editions (
 id uuid primary key default gen_random_uuid(),
 title text not null check(char_length(btrim(title)) between 3 and 120),
 year integer check(year between 1980 and 2200),
 description text not null default '' check(char_length(description)<=2000),
 response_count integer not null default 0 check(response_count>=0),
 source_hash text unique check(source_hash is null or source_hash ~ '^[0-9a-f]{64}$'),
 status text not null default 'draft' check(status in ('draft','reference','archived')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create unique index ujelab_one_census_reference on public.ujelab_census_editions(status) where status='reference';
create table public.ujelab_audit (
 id bigint generated always as identity primary key,
 actor_id uuid references auth.users(id) on delete set null,
 entity text not null,
 entity_id uuid,
 action text not null,
 before_data jsonb,
 after_data jsonb,
 created_at timestamptz not null default now()
);
create index ujelab_profiles_district_idx on public.ujelab_profiles(district_id);
create index ujelab_access_scope_idx on public.ujelab_access(district_id);
create index ujelab_audit_recent_idx on public.ujelab_audit(created_at desc);

create function ujelab_private.national()
returns boolean language sql stable security definer set search_path=''
as $$select exists(select 1 from public.ujelab_access where user_id=(select auth.uid()) and role='national_admin' and enabled)$$;
create function ujelab_private.scope()
returns uuid language sql stable security definer set search_path=''
as $$select district_id from public.ujelab_access where user_id=(select auth.uid()) and role='district_admin' and enabled$$;
create function ujelab_private.active()
returns boolean language sql stable security definer set search_path=''
as $$select exists(select 1 from public.ujelab_access where user_id=(select auth.uid()) and enabled)$$;
create function ujelab_private.audit_change()
returns trigger language plpgsql security definer set search_path=''
as $$
declare previous jsonb; current_value jsonb; target uuid;
begin
 previous:=case when tg_op='INSERT' then null else to_jsonb(old) end;
 current_value:=case when tg_op='DELETE' then null else to_jsonb(new) end;
 target:=coalesce((current_value->>'id')::uuid,(previous->>'id')::uuid,
                  (current_value->>'user_id')::uuid,(previous->>'user_id')::uuid);
 insert into public.ujelab_audit(actor_id,entity,entity_id,action,before_data,after_data)
 values(auth.uid(),tg_table_name,target,lower(tg_op),previous,current_value);
 return coalesce(new,old);
end;$$;
create function ujelab_private.new_user()
returns trigger language plpgsql security definer set search_path=''
as $$
declare display_name text; declared_district uuid;
begin
 display_name:=left(btrim(coalesce(new.raw_user_meta_data->>'full_name',new.raw_user_meta_data->>'name','Participante')),120);
 if char_length(display_name)<2 then display_name:='Participante';end if;
 select id into declared_district from public.ujelab_districts
  where id::text=new.raw_user_meta_data->>'district_id' and status<>'archived';
 insert into public.ujelab_profiles(id,full_name,district_id) values(new.id,display_name,declared_district);
 -- Los metadatos del registro no conceden roles.
 insert into public.ujelab_access(user_id,role,enabled) values(new.id,'member',true);
 return new;
end;$$;
create trigger ujelab_after_auth_signup after insert on auth.users for each row execute function ujelab_private.new_user();

alter table public.ujelab_profiles enable row level security;
alter table public.ujelab_access enable row level security;
alter table public.ujelab_districts enable row level security;
alter table public.ujelab_census_editions enable row level security;
alter table public.ujelab_audit enable row level security;

revoke all on public.ujelab_profiles,public.ujelab_access,public.ujelab_districts,
 public.ujelab_census_editions,public.ujelab_audit from public,anon,authenticated;
revoke all on sequence public.ujelab_audit_id_seq from public,anon,authenticated;
grant select on public.ujelab_profiles,public.ujelab_access,public.ujelab_districts,
 public.ujelab_census_editions,public.ujelab_audit to authenticated;
grant select(id,name,slug,department,description,status,created_at,updated_at) on public.ujelab_districts to anon;
create policy ujelab_profiles_read on public.ujelab_profiles for select to authenticated
 using(id=(select auth.uid()) or (select ujelab_private.national()) or district_id=(select ujelab_private.scope()));
create policy ujelab_access_read on public.ujelab_access for select to authenticated
 using(user_id=(select auth.uid()) or (select ujelab_private.national()));
create policy ujelab_districts_public_read on public.ujelab_districts for select to anon using(status<>'archived');
create policy ujelab_districts_read on public.ujelab_districts for select to authenticated
 using(status<>'archived' or (select ujelab_private.national()) or id=(select ujelab_private.scope()));
create policy ujelab_census_read on public.ujelab_census_editions for select to authenticated
 using(status='reference' or (select ujelab_private.national()));
create policy ujelab_audit_read on public.ujelab_audit for select to authenticated
 using((select ujelab_private.national()));

create view public.ujelab_public_districts with(security_invoker=true) as
 select id,name,slug,department,description,status,created_at,updated_at from public.ujelab_districts where status<>'archived';
grant select on public.ujelab_public_districts to anon,authenticated;

create function public.ujelab_update_my_profile(p_full_name text,p_district_id uuid default null)
returns public.ujelab_profiles language plpgsql security definer set search_path=''
as $$
declare result public.ujelab_profiles;
begin
 if not ujelab_private.active() then raise exception 'Tu acceso está suspendido.' using errcode='42501';end if;
 if p_district_id is not null and not exists(select 1 from public.ujelab_districts where id=p_district_id and status<>'archived')
 then raise exception 'Selecciona un distrito disponible.';end if;
 update public.ujelab_profiles set full_name=btrim(p_full_name),district_id=p_district_id,updated_at=now()
 where id=auth.uid() returning * into result;
 if not found then raise exception 'No se encontró el perfil.';end if;
 return result;
end;$$;

create function public.ujelab_save_district(p_id uuid,p_name text,p_slug text,p_department text,p_description text,p_status text,p_president_id uuid default null)
returns public.ujelab_districts language plpgsql security definer set search_path=''
as $$
declare old_row public.ujelab_districts; result public.ujelab_districts;
begin
 if p_id is null then
   if not ujelab_private.national() then raise exception 'Solo la administración nacional puede crear distritos.' using errcode='42501';end if;
   insert into public.ujelab_districts(name,slug,department,description,status,president_id)
   values(btrim(p_name),p_slug,nullif(btrim(p_department),''),p_description,p_status,p_president_id) returning * into result;
 else
   select * into old_row from public.ujelab_districts where id=p_id for update;
   if not found then raise exception 'No se encontró el distrito.';end if;
   if not ujelab_private.national() then
     if p_id is distinct from ujelab_private.scope() then raise exception 'Solo puedes gestionar tu distrito.' using errcode='42501';end if;
     if p_name is distinct from old_row.name or p_slug is distinct from old_row.slug or p_status is distinct from old_row.status or p_president_id is distinct from old_row.president_id
     then raise exception 'El nombre, estado y presidente se gestionan desde la nacional.' using errcode='42501';end if;
   end if;
   update public.ujelab_districts set name=btrim(p_name),slug=p_slug,department=nullif(btrim(p_department),''),
    description=p_description,status=p_status,president_id=p_president_id,updated_at=now() where id=p_id returning * into result;
 end if;
 return result;
end;$$;

create function public.ujelab_set_access(p_user_id uuid,p_role text,p_district_id uuid default null,p_enabled boolean default true)
returns public.ujelab_access language plpgsql security definer set search_path=''
as $$
declare current_access public.ujelab_access; result public.ujelab_access;
begin
 perform pg_catalog.pg_advisory_xact_lock(4894271001);
 if not ujelab_private.national() then raise exception 'Solo la administración nacional puede asignar permisos.' using errcode='42501';end if;
 select * into current_access from public.ujelab_access where user_id=p_user_id for update;
 if not found then raise exception 'La persona debe registrarse primero.';end if;
 if current_access.role='national_admin' and current_access.enabled and (p_role<>'national_admin' or not p_enabled)
   and (select count(*) from public.ujelab_access where role='national_admin' and enabled)=1
 then raise exception 'Debe permanecer al menos un administrador nacional activo.';end if;
 update public.ujelab_access set role=p_role,district_id=p_district_id,enabled=p_enabled,updated_at=now()
 where user_id=p_user_id returning * into result;
 return result;
end;$$;

create function public.ujelab_save_census_edition(p_id uuid,p_title text,p_year integer,p_description text,p_response_count integer,p_status text)
returns public.ujelab_census_editions language plpgsql security definer set search_path=''
as $$
declare result public.ujelab_census_editions;
begin
 if not ujelab_private.national() then raise exception 'Solo la administración nacional puede gestionar las ediciones.' using errcode='42501';end if;
 if p_status not in ('draft','archived') then raise exception 'La edición de referencia se configura con la integración de sus datos.';end if;
 if p_id is null then
  insert into public.ujelab_census_editions(title,year,description,response_count,status)
  values(btrim(p_title),p_year,p_description,p_response_count,p_status) returning * into result;
 else
  if exists(select 1 from public.ujelab_census_editions where id=p_id and status='reference')
  then raise exception 'El censo de referencia se conserva íntegro. Registra una nueva edición.';end if;
  update public.ujelab_census_editions set title=btrim(p_title),year=p_year,description=p_description,
   response_count=p_response_count,status=p_status,updated_at=now() where id=p_id returning * into result;
 end if;
 if result.id is null then raise exception 'No se encontró la edición.';end if;
 return result;
end;$$;

revoke execute on all functions in schema ujelab_private from public,anon,authenticated;
grant execute on function ujelab_private.national(),ujelab_private.scope(),ujelab_private.active() to authenticated;
revoke execute on function public.ujelab_update_my_profile(text,uuid),public.ujelab_save_district(uuid,text,text,text,text,text,uuid),
 public.ujelab_set_access(uuid,text,uuid,boolean),public.ujelab_save_census_edition(uuid,text,integer,text,integer,text) from public,anon;
grant execute on function public.ujelab_update_my_profile(text,uuid),public.ujelab_save_district(uuid,text,text,text,text,text,uuid),
 public.ujelab_set_access(uuid,text,uuid,boolean),public.ujelab_save_census_edition(uuid,text,integer,text,integer,text) to authenticated;

create trigger ujelab_districts_audit after insert or update or delete on public.ujelab_districts for each row execute function ujelab_private.audit_change();
create trigger ujelab_profiles_audit after insert or update or delete on public.ujelab_profiles for each row execute function ujelab_private.audit_change();
create trigger ujelab_access_audit after insert or update or delete on public.ujelab_access for each row execute function ujelab_private.audit_change();
create trigger ujelab_census_audit after insert or update or delete on public.ujelab_census_editions for each row execute function ujelab_private.audit_change();

insert into public.ujelab_districts(name,slug,status,description) values
 ('El Alto','el-alto','active',''),('Cordillera','cordillera','active',''),('La Paz','la-paz','active',''),
 ('Península','peninsula','active',''),('Cochabamba','cochabamba','planned','Figura en el censo. Formalización anunciada para la siguiente gestión, pendiente de confirmación institucional.'),
 ('Santa Cruz','santa-cruz','active',''),('Nor Yungas','nor-yungas','active',''),('Sud Yungas','sud-yungas','active',''),
 ('Frontera','frontera','active',''),('Asunta','asunta','active',''),('Altiplano Sud','altiplano-sud','active',''),
 ('Alto Beni','alto-beni','active',''),('Lago Norte','lago-norte','active',''),('Pacajes','pacajes','active',''),('Camacho','camacho','active','');
insert into public.ujelab_census_editions(title,description,response_count,status,source_hash) values
 ('Censo nacional de referencia','Censo físico anónimo recibido. 22 campos. La edición conserva sus denominaciones originales.',816,'reference','0fc1edf586e73d4876b97a0273b36394c964baf26cd133fac84a20b73ca4bd61');

-- Vincula cuentas previas del proyecto sin conceder privilegios.
insert into public.ujelab_profiles(id,full_name)
select id,case when char_length(btrim(coalesce(raw_user_meta_data->>'full_name',raw_user_meta_data->>'name','')))>=2
 then left(btrim(coalesce(raw_user_meta_data->>'full_name',raw_user_meta_data->>'name')),120) else 'Participante' end
from auth.users on conflict(id) do nothing;
insert into public.ujelab_access(user_id) select id from public.ujelab_profiles on conflict(user_id) do nothing;

-- No se promueve automáticamente al primer usuario. El alta del primer administrador
-- se realiza desde una sesión de administración de base de datos confiable.
commit;
