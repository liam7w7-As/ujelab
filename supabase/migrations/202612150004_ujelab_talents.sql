-- UJELAB / Fase 6 / CONSULTA COMPLETA. Ejecutar UNA VEZ en su proyecto independiente.
-- Requiere la fase 3. No convierte respuestas del censo en perfiles personales.
begin;
do $$begin if to_regclass('public.ujelab_access') is null then raise exception 'Instala primero las cuentas de UJELAB.';end if;end;$$;
create table public.ujelab_talent_profiles(
 id uuid primary key default gen_random_uuid(),
 display_name text not null check(char_length(btrim(display_name)) between 2 and 100),
 district_id uuid references public.ujelab_districts(id),
 kind text not null check(kind in ('profession','trade','talent','student')),
 area text not null check(area in ('salud','educacion','agro','construccion','tecnologia','comunicacion','musica','administracion','social','misiones','otros')),
 profession text not null default '' check(char_length(profession)<=120),
 bio text not null default '' check(char_length(bio)<=1600),
 skills text[] not null default '{}' check(cardinality(skills)<=12),
 durations text[] not null default '{}' check(cardinality(durations)<=3 and durations <@ array['short','medium','long']::text[]),
 modality text not null check(modality in ('onsite','remote','mixed')),
 accepting_requests boolean not null default true,
 public_consent boolean not null default false,
 status text not null default 'draft' check(status in ('draft','pending','published','changes','paused')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(status not in ('pending','published') or (public_consent and district_id is not null and char_length(btrim(profession))>=2 and char_length(btrim(bio))>=30 and cardinality(skills)>0 and cardinality(durations)>0))
);
create table public.ujelab_talent_private(
 id uuid primary key references public.ujelab_talent_profiles(id) on delete cascade,
 user_id uuid not null unique references auth.users(id) on delete cascade,
 phone text not null default '' check(phone='' or phone ~ '^[0-9]{8,15}$'),
 contact_consent boolean not null default false,
 review_note text not null default '' check(char_length(review_note)<=1000),
 reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id) on delete set null,
 check(contact_consent or phone='')
);
create table public.ujelab_talent_requests(
 id uuid primary key default gen_random_uuid(),
 talent_id uuid not null references public.ujelab_talent_profiles(id),
 requester_id uuid references auth.users(id) on delete set null,
 request_key uuid not null,
 request_fingerprint text not null,
 title text not null check(char_length(btrim(title)) between 4 and 120),
 description text not null check(char_length(btrim(description)) between 30 and 1500),
 requester_name text not null check(char_length(btrim(requester_name)) between 2 and 120),
 requester_phone text not null check(requester_phone ~ '^[0-9]{8,15}$'),
 status text not null default 'new' check(status in ('new','coordinating','agreed','completed','declined','cancelled')),
 reply text not null default '' check(char_length(reply)<=1000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(requester_id,request_key)
);
create unique index ujelab_talent_one_active_request on public.ujelab_talent_requests(requester_id,talent_id) where status in ('new','coordinating','agreed');
create index ujelab_talent_directory_filter on public.ujelab_talent_profiles(status,district_id,area);
create index ujelab_talent_request_target on public.ujelab_talent_requests(talent_id,status);
create function public.ujelab_talent_can_review(p_id uuid) returns boolean language sql stable security definer set search_path='' as $$
 select ujelab_private.national() or exists(select 1 from public.ujelab_talent_profiles p where p.id=p_id and p.district_id=ujelab_private.scope())
$$;
create function public.ujelab_talent_can_manage(p_id uuid) returns boolean language sql stable security definer set search_path='' as $$
 select public.ujelab_talent_can_review(p_id) or (ujelab_private.active() and exists(select 1 from public.ujelab_talent_private m where m.id=p_id and m.user_id=auth.uid()))
$$;
create function public.ujelab_talent_visible(p_id uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.ujelab_talent_profiles p
 join public.ujelab_talent_private m on m.id=p.id
 join public.ujelab_access a on a.user_id=m.user_id and a.enabled
 join public.ujelab_districts d on d.id=p.district_id and d.status='active'
 where p.id=p_id and p.status='published' and p.public_consent and m.contact_consent and m.phone<>'')
$$;
revoke execute on function public.ujelab_talent_can_review(uuid),public.ujelab_talent_can_manage(uuid),public.ujelab_talent_visible(uuid) from public,anon,authenticated;
grant execute on function public.ujelab_talent_can_review(uuid),public.ujelab_talent_can_manage(uuid) to authenticated;
grant execute on function public.ujelab_talent_visible(uuid) to anon,authenticated;
alter table public.ujelab_talent_profiles enable row level security;
alter table public.ujelab_talent_private enable row level security;
alter table public.ujelab_talent_requests enable row level security;
revoke all on public.ujelab_talent_profiles,public.ujelab_talent_private,public.ujelab_talent_requests from public,anon,authenticated;
grant select on public.ujelab_talent_profiles to anon,authenticated;
grant select on public.ujelab_talent_private to authenticated;
grant select(id,talent_id,requester_id,title,description,requester_name,requester_phone,status,reply,created_at,updated_at) on public.ujelab_talent_requests to authenticated;
create policy ujelab_talent_public on public.ujelab_talent_profiles for select to anon using(public.ujelab_talent_visible(id));
create policy ujelab_talent_auth on public.ujelab_talent_profiles for select to authenticated using(public.ujelab_talent_visible(id) or public.ujelab_talent_can_manage(id));
create policy ujelab_talent_private_read on public.ujelab_talent_private for select to authenticated using(public.ujelab_talent_can_manage(id));
create policy ujelab_talent_request_read on public.ujelab_talent_requests for select to authenticated using(
 public.ujelab_talent_can_review(talent_id) or (requester_id=auth.uid() and ujelab_private.active()));
create view public.ujelab_public_talents with(security_invoker=true) as
 select p.id,p.display_name,p.district_id,d.name as district_name,d.slug as district_slug,d.department,
 p.kind,p.area,p.profession,p.bio,p.skills,p.durations,p.modality,p.accepting_requests,p.status,p.created_at,p.updated_at
 from public.ujelab_talent_profiles p join public.ujelab_districts d on d.id=p.district_id where public.ujelab_talent_visible(p.id);
revoke all on public.ujelab_public_talents from public,anon,authenticated;
grant select on public.ujelab_public_talents to anon,authenticated;

create function public.ujelab_talent_save_profile(p_record jsonb,p_contact jsonb,p_submit boolean default false)
returns void language plpgsql security definer set search_path='' as $$
declare current_row public.ujelab_talent_profiles; target uuid; requested uuid; target_district uuid;
 skills_value text[]; durations_value text[]; publish_consent boolean; contact_allowed boolean; phone_value text;
begin
 if not ujelab_private.active() then raise exception 'Inicia sesión con una cuenta habilitada para guardar tu perfil.' using errcode='42501';end if;
 if jsonb_typeof(p_record) is distinct from 'object' or jsonb_typeof(p_contact) is distinct from 'object' then raise exception 'El perfil no es válido.';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('talento:'||auth.uid()::text,0));
 select id into target from public.ujelab_talent_private where user_id=auth.uid();
 requested:=nullif(p_record->>'id','')::uuid;
 if requested is not null and requested is distinct from target then raise exception 'Solo puedes editar tu propio perfil.' using errcode='42501';end if;
 if target is not null then
  select * into current_row from public.ujelab_talent_profiles where id=target for update;
  if current_row.updated_at is distinct from (p_record->>'updated_at')::timestamptz then raise exception 'Tu perfil cambió. Actualiza la página antes de guardarlo.';end if;
 else target:=gen_random_uuid();
 end if;
 target_district:=nullif(p_record->>'district_id','')::uuid;
 if target_district is not null and not exists(select 1 from public.ujelab_districts where id=target_district and status<>'archived') then raise exception 'Selecciona un distrito disponible.';end if;
 if jsonb_typeof(p_record->'skills') is distinct from 'array' or jsonb_typeof(p_record->'durations') is distinct from 'array' then raise exception 'Revisa las habilidades y los plazos disponibles.';end if;
 select coalesce(array_agg(distinct btrim(x) order by btrim(x)),'{}'::text[]) into skills_value from jsonb_array_elements_text(p_record->'skills') x;
 select coalesce(array_agg(distinct x order by x),'{}'::text[]) into durations_value from jsonb_array_elements_text(p_record->'durations') x;
 if exists(select 1 from unnest(skills_value) x where x is null or char_length(x) not between 1 and 40) then raise exception 'Cada habilidad admite de 1 a 40 caracteres.';end if;
 publish_consent:=coalesce((p_record->>'public_consent')::boolean,false);
 contact_allowed:=coalesce((p_contact->>'contact_consent')::boolean,false);
 phone_value:=case when contact_allowed then btrim(coalesce(p_contact->>'phone','')) else '' end;
 if contact_allowed and phone_value !~ '^[0-9]{8,15}$' then raise exception 'Completa un celular válido para los responsables.';end if;
 if coalesce(p_submit,false) then
  if not publish_consent or not contact_allowed or phone_value='' then raise exception 'Autoriza la publicación del perfil y el contacto con los responsables antes de enviarlo.';end if;
  if not exists(select 1 from public.ujelab_districts where id=target_district and status='active') then raise exception 'Para enviar el perfil, selecciona un distrito activo.';end if;
 end if;
 insert into public.ujelab_talent_profiles(id,display_name,district_id,kind,area,profession,bio,skills,durations,modality,accepting_requests,public_consent,status)
 values(target,btrim(p_record->>'display_name'),target_district,p_record->>'kind',p_record->>'area',btrim(coalesce(p_record->>'profession','')),
 btrim(coalesce(p_record->>'bio','')),skills_value,durations_value,p_record->>'modality',coalesce((p_record->>'accepting_requests')::boolean,true),
 publish_consent,case when coalesce(p_submit,false) then 'pending' else 'draft' end)
 on conflict(id) do update set display_name=excluded.display_name,district_id=excluded.district_id,kind=excluded.kind,area=excluded.area,
 profession=excluded.profession,bio=excluded.bio,skills=excluded.skills,durations=excluded.durations,modality=excluded.modality,
 accepting_requests=excluded.accepting_requests,public_consent=excluded.public_consent,status=excluded.status,updated_at=now();
 insert into public.ujelab_talent_private(id,user_id,phone,contact_consent) values(target,auth.uid(),phone_value,contact_allowed)
 on conflict(id) do update set phone=excluded.phone,contact_consent=excluded.contact_consent,review_note='',reviewed_at=null,reviewed_by=null;
end;$$;

create function public.ujelab_talent_withdraw(p_id uuid,p_updated_at timestamptz)
returns void language plpgsql security definer set search_path='' as $$
declare current_row public.ujelab_talent_profiles;
begin
 if not ujelab_private.active() or not exists(select 1 from public.ujelab_talent_private where id=p_id and user_id=auth.uid()) then raise exception 'Solo puedes retirar tu propio perfil.' using errcode='42501';end if;
 select * into current_row from public.ujelab_talent_profiles where id=p_id for update;
 if current_row.updated_at is distinct from p_updated_at then raise exception 'Tu perfil cambió. Actualiza la página.';end if;
 update public.ujelab_talent_profiles set status='paused',public_consent=false,accepting_requests=false,updated_at=now() where id=p_id;
 update public.ujelab_talent_private set phone='',contact_consent=false,review_note='',reviewed_at=null,reviewed_by=null where id=p_id;
end;$$;

create function public.ujelab_talent_review(p_id uuid,p_action text,p_note text,p_updated_at timestamptz)
returns void language plpgsql security definer set search_path='' as $$
declare current_row public.ujelab_talent_profiles; current_private public.ujelab_talent_private;
begin
 select * into current_row from public.ujelab_talent_profiles where id=p_id for update;
 if not found then raise exception 'No se encontró el perfil.';end if;
 if not public.ujelab_talent_can_review(p_id) then raise exception 'Solo puedes revisar perfiles de tu ámbito.' using errcode='42501';end if;
 if current_row.updated_at is distinct from p_updated_at then raise exception 'El perfil cambió. Actualiza la lista antes de revisarlo.';end if;
 if p_action is null or p_action not in ('approve','changes','hide') then raise exception 'Selecciona una acción válida.';end if;
 if p_action in ('approve','changes') and current_row.status<>'pending' then raise exception 'Solo se revisan perfiles enviados por sus participantes.';end if;
 if p_action='hide' and current_row.status<>'published' then raise exception 'El perfil no está publicado.';end if;
 if char_length(btrim(coalesce(p_note,'')))>1000 or (p_action in ('changes','hide') and char_length(btrim(coalesce(p_note,'')))<5) then raise exception 'Escribe un motivo de 5 a 1000 caracteres para el participante.';end if;
 if p_action='approve' then
  select * into current_private from public.ujelab_talent_private where id=p_id;
  if not current_row.public_consent or not current_private.contact_consent or current_private.phone='' or not exists(select 1 from public.ujelab_access where user_id=current_private.user_id and enabled) then raise exception 'El participante debe conservar sus autorizaciones y una cuenta habilitada.';end if;
  if not exists(select 1 from public.ujelab_districts where id=current_row.district_id and status='active') then raise exception 'El distrito debe estar activo para publicar el perfil.';end if;
 end if;
 update public.ujelab_talent_profiles set status=case p_action when 'approve' then 'published' when 'changes' then 'changes' else 'paused' end,updated_at=now() where id=p_id;
 update public.ujelab_talent_private set review_note=btrim(coalesce(p_note,'')),reviewed_at=now(),reviewed_by=auth.uid() where id=p_id;
end;$$;

create function public.ujelab_talent_send_request(p_id uuid,p_details jsonb,p_request_key uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare target public.ujelab_talent_profiles; existing public.ujelab_talent_requests; fingerprint text; request_id uuid:=gen_random_uuid();
begin
 if not ujelab_private.active() then raise exception 'Inicia sesión con una cuenta habilitada para solicitar colaboración.' using errcode='42501';end if;
 if p_id is null or jsonb_typeof(p_details) is distinct from 'object' or p_request_key is null then raise exception 'La solicitud no es válida.';end if;
 if not coalesce((p_details->>'consent')::boolean,false) then raise exception 'Autoriza el contacto con los responsables para enviar la solicitud.';end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('talento-request:'||auth.uid()::text,0));
 fingerprint:=md5(p_id::text||p_details::text);
 select * into existing from public.ujelab_talent_requests where requester_id=auth.uid() and request_key=p_request_key;
 if found then
  if existing.request_fingerprint<>fingerprint then raise exception 'Esta solicitud ya fue utilizada. Revisa Mis solicitudes.';end if;
  return existing.id;
 end if;
 select * into target from public.ujelab_talent_profiles where id=p_id for update;
 if not found or not public.ujelab_talent_visible(p_id) or not target.accepting_requests then raise exception 'Este perfil no está disponible para nuevas solicitudes.';end if;
 if exists(select 1 from public.ujelab_talent_private where id=p_id and user_id=auth.uid()) then raise exception 'No puedes enviarte una solicitud a tu propio perfil.';end if;
 if exists(select 1 from public.ujelab_talent_requests where requester_id=auth.uid() and talent_id=p_id and status in ('new','coordinating','agreed')) then raise exception 'Ya tienes una solicitud abierta para este perfil. Revisa Mis solicitudes.';end if;
 if (select count(*) from public.ujelab_talent_requests where requester_id=auth.uid() and status in ('new','coordinating','agreed'))>=5 then raise exception 'Ya tienes cinco solicitudes abiertas. Coordínalas antes de enviar otra.';end if;
 insert into public.ujelab_talent_requests(id,talent_id,requester_id,request_key,request_fingerprint,title,description,requester_name,requester_phone)
 values(request_id,p_id,auth.uid(),p_request_key,fingerprint,btrim(p_details->>'title'),btrim(p_details->>'description'),btrim(p_details->>'requester_name'),p_details->>'requester_phone');
 return request_id;
end;$$;

create function public.ujelab_talent_change_request(p_id uuid,p_status text,p_reply text,p_updated_at timestamptz)
returns void language plpgsql security definer set search_path='' as $$
declare current_row public.ujelab_talent_requests; reviewer boolean;
begin
 select * into current_row from public.ujelab_talent_requests where id=p_id for update;
 if not found then raise exception 'No se encontró la solicitud.';end if;
 reviewer:=public.ujelab_talent_can_review(current_row.talent_id);
 if not reviewer and (not ujelab_private.active() or current_row.requester_id is distinct from auth.uid()) then raise exception 'No tienes permiso para gestionar esta solicitud.' using errcode='42501';end if;
 if not reviewer and (current_row.status<>'new' or p_status is distinct from 'cancelled' or coalesce(p_reply,'')<>'') then raise exception 'Solo puedes cancelar tus solicitudes pendientes de atención.' using errcode='42501';end if;
 if current_row.updated_at is distinct from p_updated_at then raise exception 'La solicitud cambió. Actualiza la lista.';end if;
 if p_status is null or p_status not in ('new','coordinating','agreed','completed','declined','cancelled') or not(
  current_row.status=p_status or (current_row.status='new' and p_status in ('coordinating','declined','cancelled')) or
  (current_row.status='coordinating' and p_status in ('agreed','declined','cancelled')) or (current_row.status='agreed' and p_status in ('completed','cancelled')))
 then raise exception 'Ese cambio de estado no está permitido.';end if;
 if reviewer and p_status in ('declined','cancelled') and char_length(btrim(coalesce(p_reply,'')))<5 then raise exception 'Explica el motivo al solicitante.';end if;
 update public.ujelab_talent_requests set status=p_status,reply=case when reviewer then btrim(coalesce(p_reply,'')) else reply end,updated_at=now() where id=p_id;
end;$$;
revoke execute on function public.ujelab_talent_save_profile(jsonb,jsonb,boolean),public.ujelab_talent_withdraw(uuid,timestamptz),
 public.ujelab_talent_review(uuid,text,text,timestamptz),public.ujelab_talent_send_request(uuid,jsonb,uuid),
 public.ujelab_talent_change_request(uuid,text,text,timestamptz) from public,anon;
grant execute on function public.ujelab_talent_save_profile(jsonb,jsonb,boolean),public.ujelab_talent_withdraw(uuid,timestamptz),
 public.ujelab_talent_review(uuid,text,text,timestamptz),public.ujelab_talent_send_request(uuid,jsonb,uuid),
 public.ujelab_talent_change_request(uuid,text,text,timestamptz) to authenticated;
create function ujelab_private.talent_audit_change() returns trigger language plpgsql security definer set search_path='' as $$
declare previous jsonb; next_value jsonb;
begin
 previous:=case when tg_op='INSERT' then null else to_jsonb(old)-'phone'-'requester_phone'-'request_key'-'request_fingerprint' end;
 next_value:=to_jsonb(new)-'phone'-'requester_phone'-'request_key'-'request_fingerprint';
 insert into public.ujelab_audit(actor_id,entity,entity_id,action,before_data,after_data)
 values(auth.uid(),tg_table_name,new.id,lower(tg_op),previous,next_value);
 return new;
end;$$;
revoke execute on function ujelab_private.talent_audit_change() from public,anon,authenticated;
create trigger ujelab_talent_profile_audit after insert or update on public.ujelab_talent_profiles for each row execute function ujelab_private.talent_audit_change();
create trigger ujelab_talent_private_audit after insert or update on public.ujelab_talent_private for each row execute function ujelab_private.talent_audit_change();
create trigger ujelab_talent_request_audit after insert or update on public.ujelab_talent_requests for each row execute function ujelab_private.talent_audit_change();
commit;
select 'Red de talentos' as modulo,(select count(*) from public.ujelab_talent_profiles) as perfiles,(select count(*) from public.ujelab_talent_requests) as solicitudes;
