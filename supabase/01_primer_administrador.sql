-- Ejecutar DESPUÉS de la migración y de registrar/confirmar tu propia cuenta.
-- Abrir exclusivamente el SQL Editor del proyecto UJELAB ynnzzqyhzsyxuhrqfsxv.
-- Cuenta inicial autorizada por el usuario para UJELAB. Debe existir y estar confirmada.
-- La operación se cancela si la cuenta no existe o su correo no está confirmado.
do $$
declare account_id uuid;
begin
 select id into account_id from auth.users
 where lower(email)=lower('ujelab@2027.com') and email_confirmed_at is not null;
 if account_id is null then raise exception 'Registra y confirma primero la cuenta autorizada.';end if;
 update public.ujelab_access set role='national_admin',district_id=null,enabled=true,updated_at=now()
 where user_id=account_id;
 if not found then raise exception 'Instala primero la migración de UJELAB.';end if;
end;$$;
