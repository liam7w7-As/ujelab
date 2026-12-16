-- UJELAB Shop / Fase 5. CONSULTA COMPLETA.
-- Ejecutar UNA VEZ en el proyecto independiente de UJELAB, después de la fase 3.
-- No agrega productos de ejemplo. La recepción de pedidos comienza pausada.
begin;
do $$begin
 if to_regclass('public.ujelab_access') is null then raise exception 'Instala primero las cuentas de UJELAB (fase 3).';end if;
end;$$;

create table public.ujelab_shop_settings(
 id uuid primary key default '00000000-0000-4000-8000-000000000500' check(id='00000000-0000-4000-8000-000000000500'),
 whatsapp_number text not null default '' check(whatsapp_number='' or whatsapp_number ~ '^[1-9][0-9]{9,14}$'),
 accepting_orders boolean not null default false,
 announcement text not null default '' check(char_length(announcement)<=400),
 updated_at timestamptz not null default now(),
 check(not accepting_orders or whatsapp_number<>'')
);
create table public.ujelab_shop_categories(
 id uuid primary key default gen_random_uuid(),
 name text not null check(char_length(btrim(name)) between 2 and 60),
 active boolean not null default true,
 position integer not null default 0 check(position between 0 and 999),
 updated_at timestamptz not null default now()
);
create unique index ujelab_shop_category_name on public.ujelab_shop_categories(lower(btrim(name)));
create table public.ujelab_shop_products(
 id uuid primary key default gen_random_uuid(),
 category_id uuid references public.ujelab_shop_categories(id),
 name text not null check(char_length(btrim(name)) between 2 and 120),
 sku text not null unique check(char_length(sku) between 2 and 40),
 description text not null default '' check(char_length(description)<=3000),
 price_cents integer not null check(price_cents between 1 and 10000000),
 stock integer not null default 0 check(stock between 0 and 1000000),
 image_url text not null default '' check(char_length(image_url)<=2048 and (image_url='' or image_url ~ '^https://[^/@?#[:space:]]+([/?#]|$)')),
 featured boolean not null default false,
 status text not null default 'draft' check(status in ('draft','published','archived')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index ujelab_shop_product_catalog on public.ujelab_shop_products(status,category_id);
create table public.ujelab_shop_orders(
 id uuid primary key default gen_random_uuid(),
 number bigint generated always as identity unique,
 customer_id uuid references auth.users(id) on delete set null,
 request_key uuid not null,
 request_fingerprint text not null,
 contact_name text not null check(char_length(btrim(contact_name)) between 2 and 120),
 contact_phone text not null check(contact_phone ~ '^[0-9]{8,15}$'),
 district_id uuid references public.ujelab_districts(id),
 fulfillment text not null check(fulfillment in ('pickup','shipping')),
 note text not null default '' check(char_length(note)<=1000),
 status text not null default 'pending' check(status in ('pending','confirmed','completed','cancelled')),
 payment_status text not null default 'pending' check(payment_status in ('pending','paid','refund_pending','refunded')),
 total_cents bigint not null check(total_cents between 1 and 1000000000),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique(customer_id,request_key),
 check(status<>'completed' or payment_status='paid'),
 check(payment_status not in ('refund_pending','refunded') or status='cancelled')
);
create index ujelab_shop_order_customer on public.ujelab_shop_orders(customer_id,created_at desc);
create index ujelab_shop_order_status on public.ujelab_shop_orders(status,created_at desc);
create table public.ujelab_shop_order_items(
 id uuid primary key default gen_random_uuid(),
 order_id uuid not null references public.ujelab_shop_orders(id),
 product_id uuid not null references public.ujelab_shop_products(id),
 product_name text not null,
 sku text not null,
 quantity integer not null check(quantity between 1 and 20),
 unit_price_cents integer not null check(unit_price_cents between 1 and 10000000),
 line_total_cents bigint generated always as (quantity::bigint*unit_price_cents) stored,
 unique(order_id,product_id)
);
create index ujelab_shop_item_order on public.ujelab_shop_order_items(order_id);
alter table public.ujelab_shop_settings enable row level security;
alter table public.ujelab_shop_categories enable row level security;
alter table public.ujelab_shop_products enable row level security;
alter table public.ujelab_shop_orders enable row level security;
alter table public.ujelab_shop_order_items enable row level security;
revoke all on public.ujelab_shop_settings,public.ujelab_shop_categories,public.ujelab_shop_products,public.ujelab_shop_orders,public.ujelab_shop_order_items from public,anon,authenticated;
revoke all on sequence public.ujelab_shop_orders_number_seq from public,anon,authenticated;
grant select on public.ujelab_shop_settings,public.ujelab_shop_categories,public.ujelab_shop_products to anon,authenticated;
grant select(id,number,customer_id,contact_name,contact_phone,district_id,fulfillment,note,status,payment_status,total_cents,created_at,updated_at) on public.ujelab_shop_orders to authenticated;
grant select on public.ujelab_shop_order_items to authenticated;
create policy ujelab_shop_settings_read on public.ujelab_shop_settings for select to anon,authenticated using(true);
create policy ujelab_shop_category_public on public.ujelab_shop_categories for select to anon using(active);
create policy ujelab_shop_category_auth on public.ujelab_shop_categories for select to authenticated using(active or (select ujelab_private.national()));
create policy ujelab_shop_product_public on public.ujelab_shop_products for select to anon
 using(status='published' and (category_id is null or exists(select 1 from public.ujelab_shop_categories c where c.id=category_id and c.active)));
create policy ujelab_shop_product_auth on public.ujelab_shop_products for select to authenticated
 using((select ujelab_private.national()) or (status='published' and (category_id is null or exists(select 1 from public.ujelab_shop_categories c where c.id=category_id and c.active))));
create policy ujelab_shop_order_read on public.ujelab_shop_orders for select to authenticated
 using((select ujelab_private.national()) or (customer_id=(select auth.uid()) and (select ujelab_private.active())));
create policy ujelab_shop_items_read on public.ujelab_shop_order_items for select to authenticated
 using(exists(select 1 from public.ujelab_shop_orders o where o.id=order_id));

create function public.ujelab_shop_save_settings(p_number text,p_open boolean,p_announcement text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not ujelab_private.national() then raise exception 'Solo la administración nacional puede gestionar UJELAB Shop.' using errcode='42501';end if;
 update public.ujelab_shop_settings set whatsapp_number=btrim(p_number),accepting_orders=p_open,announcement=btrim(p_announcement),updated_at=now();
end;$$;

create function public.ujelab_shop_save_category(p_record jsonb)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not ujelab_private.national() then raise exception 'Solo la administración nacional puede gestionar las categorías.' using errcode='42501';end if;
 if nullif(p_record->>'id','') is null then
  insert into public.ujelab_shop_categories(name,active,position) values(btrim(p_record->>'name'),coalesce((p_record->>'active')::boolean,true),coalesce((p_record->>'position')::integer,0));
 else
  update public.ujelab_shop_categories set name=btrim(p_record->>'name'),active=(p_record->>'active')::boolean,position=(p_record->>'position')::integer,updated_at=now() where id=(p_record->>'id')::uuid;
  if not found then raise exception 'No se encontró la categoría.';end if;
 end if;
end;$$;

create function public.ujelab_shop_save_product(p_record jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare old_row public.ujelab_shop_products; target uuid; category uuid;
begin
 if not ujelab_private.national() then raise exception 'Solo la administración nacional puede gestionar los productos.' using errcode='42501';end if;
 target:=coalesce(nullif(p_record->>'id','')::uuid,gen_random_uuid());
 category:=nullif(p_record->>'category_id','')::uuid;
 if nullif(p_record->>'id','') is not null then
  select * into old_row from public.ujelab_shop_products where id=target for update;
  if not found then raise exception 'No se encontró el producto.';end if;
  if old_row.updated_at is distinct from (p_record->>'updated_at')::timestamptz then raise exception 'El producto cambió. Actualiza la lista antes de volver a guardarlo.';end if;
 end if;
 if p_record->>'status'='published' and category is not null and not exists(select 1 from public.ujelab_shop_categories where id=category and active)
 then raise exception 'Activa la categoría antes de publicar el producto.';end if;
 insert into public.ujelab_shop_products(id,category_id,name,sku,description,price_cents,stock,image_url,featured,status)
 values(target,category,btrim(p_record->>'name'),coalesce(nullif(btrim(p_record->>'sku'),''),'UJE-'||upper(left(target::text,8))),
 btrim(coalesce(p_record->>'description','')),(p_record->>'price_cents')::integer,(p_record->>'stock')::integer,
 btrim(coalesce(p_record->>'image_url','')),coalesce((p_record->>'featured')::boolean,false),p_record->>'status')
 on conflict(id) do update set category_id=excluded.category_id,name=excluded.name,sku=excluded.sku,description=excluded.description,
 price_cents=excluded.price_cents,stock=excluded.stock,image_url=excluded.image_url,featured=excluded.featured,status=excluded.status,updated_at=now();
end;$$;

create function public.ujelab_shop_place_order(p_items jsonb,p_details jsonb,p_request_key uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare existing public.ujelab_shop_orders; current_product public.ujelab_shop_products;
 entry jsonb; total bigint:=0; target uuid:=gen_random_uuid(); count_items integer; fingerprint text; destination uuid; quantity_value integer;
begin
 if not ujelab_private.active() then raise exception 'Inicia sesión con una cuenta habilitada para solicitar tu pedido.' using errcode='42501';end if;
 if p_request_key is null then raise exception 'Falta el identificador de la solicitud.';end if;
 if jsonb_typeof(p_items) is distinct from 'array' or jsonb_typeof(p_details) is distinct from 'object' then raise exception 'La solicitud no es válida.';end if;
 count_items:=jsonb_array_length(p_items);
 if count_items not between 1 and 20 then raise exception 'El carrito debe tener entre 1 y 20 productos diferentes.';end if;
 fingerprint:=md5(p_items::text||p_details::text);
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('ujelab-shop:'||auth.uid()::text,0));
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text||p_request_key::text,0));
 select * into existing from public.ujelab_shop_orders where customer_id=auth.uid() and request_key=p_request_key;
 if found then
  if existing.request_fingerprint<>fingerprint then raise exception 'Esta solicitud ya fue utilizada. Revisa Mis pedidos.';end if;
  return existing.id;
 end if;
 if not exists(select 1 from public.ujelab_shop_settings where accepting_orders and whatsapp_number<>'') then raise exception 'La recepción de pedidos está pausada.';end if;
 if (select count(*) from public.ujelab_shop_orders where customer_id=auth.uid() and status='pending')>=5 then raise exception 'Ya tienes cinco pedidos pendientes. Coordínalos antes de solicitar otro.';end if;
 if (select count(distinct x->>'product_id') from jsonb_array_elements(p_items) x)<>count_items then raise exception 'El carrito contiene productos repetidos.';end if;
 destination:=nullif(p_details->>'district_id','')::uuid;
 if destination is not null and not exists(select 1 from public.ujelab_districts where id=destination and status<>'archived') then raise exception 'Selecciona un distrito disponible.';end if;
 -- Bloqueos en orden estable. El servidor verifica las cantidades y calcula el precio.
 for entry in select value from jsonb_array_elements(p_items) order by value->>'product_id' loop
  if jsonb_typeof(entry->'quantity') is distinct from 'number' or (entry->>'quantity') !~ '^[0-9]+$'
   or jsonb_typeof(entry->'unit_price_cents') is distinct from 'number' or (entry->>'unit_price_cents') !~ '^[0-9]+$'
  then raise exception 'La cantidad o el precio del carrito no son válidos.';end if;
  quantity_value:=(entry->>'quantity')::integer;
  if quantity_value not between 1 and 20 then raise exception 'La cantidad debe estar entre 1 y 20 unidades.';end if;
  select * into current_product from public.ujelab_shop_products where id=(entry->>'product_id')::uuid for update;
  if not found or current_product.status<>'published' then raise exception 'Un producto ya no está disponible. Actualiza tu carrito.';end if;
  if current_product.category_id is not null and not exists(select 1 from public.ujelab_shop_categories where id=current_product.category_id and active)
   then raise exception 'Un producto ya no está disponible. Actualiza tu carrito.';end if;
  if current_product.price_cents<>(entry->>'unit_price_cents')::integer then raise exception 'El precio de un producto cambió. Revisa el carrito antes de continuar.';end if;
  if current_product.stock<quantity_value then raise exception 'No hay suficientes unidades de %.',current_product.name;end if;
  total:=total+current_product.price_cents::bigint*quantity_value;
 end loop;
 insert into public.ujelab_shop_orders(id,customer_id,request_key,request_fingerprint,contact_name,contact_phone,district_id,fulfillment,note,total_cents)
 values(target,auth.uid(),p_request_key,fingerprint,btrim(p_details->>'contact_name'),p_details->>'contact_phone',destination,
 p_details->>'fulfillment',btrim(coalesce(p_details->>'note','')),total);
 insert into public.ujelab_shop_order_items(order_id,product_id,product_name,sku,quantity,unit_price_cents)
 select target,p.id,p.name,p.sku,(x->>'quantity')::integer,p.price_cents
 from jsonb_array_elements(p_items) x join public.ujelab_shop_products p on p.id=(x->>'product_id')::uuid;
 return target;
end;$$;

create function public.ujelab_shop_change_order(p_id uuid,p_status text,p_payment text,p_updated_at timestamptz)
returns void language plpgsql security definer set search_path='' as $$
declare current_order public.ujelab_shop_orders; line record; national boolean; next_payment text;
begin
 national:=ujelab_private.national();
 select * into current_order from public.ujelab_shop_orders where id=p_id for update;
 if not found then raise exception 'No se encontró el pedido.';end if;
 if not national and (not ujelab_private.active() or current_order.customer_id is distinct from auth.uid()) then raise exception 'No tienes permiso para gestionar este pedido.' using errcode='42501';end if;
 if not national and (current_order.status<>'pending' or p_status<>'cancelled' or p_payment<>'pending') then raise exception 'Solo puedes cancelar tus pedidos pendientes de confirmación.' using errcode='42501';end if;
 if current_order.updated_at is distinct from p_updated_at then raise exception 'El pedido cambió. Actualiza la lista antes de continuar.';end if;
 if p_status is null or p_payment is null or p_status not in ('pending','confirmed','completed','cancelled') or p_payment not in ('pending','paid','refund_pending','refunded') then raise exception 'Selecciona un estado válido.';end if;
 if not((current_order.status='pending' and p_status in ('pending','confirmed','cancelled')) or
        (current_order.status='confirmed' and p_status in ('confirmed','completed','cancelled')) or current_order.status=p_status)
 then raise exception 'Ese cambio de estado no está permitido.';end if;
 next_payment:=p_payment;
 if p_status='cancelled' and current_order.payment_status='paid' then next_payment:='refund_pending';end if;
 if current_order.payment_status='pending' and next_payment not in ('pending','paid') then raise exception 'No hay un pago registrado que devolver.';end if;
 if current_order.payment_status='paid' and next_payment not in ('paid','refund_pending') then raise exception 'El pago registrado debe conservarse o quedar pendiente de devolución.';end if;
 if current_order.payment_status='refund_pending' and next_payment not in ('refund_pending','refunded') then raise exception 'Completa o conserva el registro de devolución.';end if;
 if current_order.payment_status='refunded' and next_payment<>'refunded' then raise exception 'La devolución registrada se conserva.';end if;
 if next_payment='paid' and p_status not in ('confirmed','completed') then raise exception 'Confirma el pedido antes de registrar su pago.';end if;
 if next_payment in ('refund_pending','refunded') and p_status<>'cancelled' then raise exception 'Las devoluciones corresponden a pedidos cancelados.';end if;
 if p_status='completed' and next_payment<>'paid' then raise exception 'Registra el pago antes de marcar la entrega.';end if;
 if current_order.status='pending' and p_status='confirmed' then
  for line in select p.id,p.name,p.stock,p.status,p.category_id,i.quantity from public.ujelab_shop_order_items i join public.ujelab_shop_products p on p.id=i.product_id where i.order_id=p_id order by p.id for update of p loop
   if line.status<>'published' or line.stock<line.quantity or (line.category_id is not null and not exists(select 1 from public.ujelab_shop_categories where id=line.category_id and active))
   then raise exception 'No hay disponibilidad suficiente para confirmar %.',line.name;end if;
   update public.ujelab_shop_products set stock=stock-line.quantity,updated_at=now() where id=line.id;
  end loop;
 elsif current_order.status='confirmed' and p_status='cancelled' then
  for line in select p.id,i.quantity from public.ujelab_shop_order_items i join public.ujelab_shop_products p on p.id=i.product_id where i.order_id=p_id order by p.id for update of p loop
   update public.ujelab_shop_products set stock=stock+line.quantity,updated_at=now() where id=line.id;
  end loop;
 end if;
 update public.ujelab_shop_orders set status=p_status,payment_status=next_payment,updated_at=now() where id=p_id;
end;$$;

revoke execute on function public.ujelab_shop_save_settings(text,boolean,text),public.ujelab_shop_save_category(jsonb),
 public.ujelab_shop_save_product(jsonb),public.ujelab_shop_place_order(jsonb,jsonb,uuid),
 public.ujelab_shop_change_order(uuid,text,text,timestamptz) from public,anon;
grant execute on function public.ujelab_shop_save_settings(text,boolean,text),public.ujelab_shop_save_category(jsonb),
 public.ujelab_shop_save_product(jsonb),public.ujelab_shop_place_order(jsonb,jsonb,uuid),
 public.ujelab_shop_change_order(uuid,text,text,timestamptz) to authenticated;

create trigger ujelab_shop_settings_audit after update on public.ujelab_shop_settings for each row execute function ujelab_private.audit_change();
create trigger ujelab_shop_categories_audit after insert or update on public.ujelab_shop_categories for each row execute function ujelab_private.audit_change();
create trigger ujelab_shop_products_audit after insert or update on public.ujelab_shop_products for each row execute function ujelab_private.audit_change();
create trigger ujelab_shop_orders_audit after insert or update on public.ujelab_shop_orders for each row execute function ujelab_private.audit_change();

-- Número de prueba autorizado por el responsable. Puede cambiarse desde el panel.
insert into public.ujelab_shop_settings(whatsapp_number,announcement)
 values('59160172032','Elige tus favoritos y coordina tu pedido con nuestro equipo.');

-- Fotografías públicas de productos. El navegador no recibe claves secretas.
-- En las pruebas locales se simula el esquema de Storage.
do $storage$
begin
 if to_regclass('storage.buckets') is not null and to_regclass('storage.objects') is not null then
  insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values('ujelab-shop','ujelab-shop',true,3145728,array['image/jpeg','image/png','image/webp']) on conflict(id) do nothing;
  execute 'create policy ujelab_shop_images_read on storage.objects for select to anon,authenticated using(bucket_id=''ujelab-shop'')';
  execute 'create policy ujelab_shop_images_upload on storage.objects for insert to authenticated with check(bucket_id=''ujelab-shop'' and name like ''products/%'' and (select ujelab_private.national()))';
 end if;
end;$storage$;
commit;
select 'UJELAB Shop' as modulo,(select count(*) from public.ujelab_shop_products) as productos,
 (select accepting_orders from public.ujelab_shop_settings) as recibe_pedidos;
