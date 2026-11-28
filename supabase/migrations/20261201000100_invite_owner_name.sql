-- The owner link already knows the person's name (they gave it when booking),
-- so the set-password page does not ask for it again. Staff invites have no
-- name on file, so invitee_name is null for them and the page still asks.
drop function if exists public.get_invite(uuid);

create function public.get_invite(p_token uuid)
returns table (farm_name text, email text, role public.farm_role, is_open boolean, invitee_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select f.name, i.email, i.role,
         (i.accepted_at is null and i.deleted_at is null and i.expires_at > now()) as is_open,
         case when i.role = 'owner' then (
           select r.full_name from public.farm_requests r
           where r.farm_id = i.farm_id and r.deleted_at is null
           order by r.created_at desc limit 1
         ) end as invitee_name
  from public.invites i
  join public.farms f on f.id = i.farm_id and f.deleted_at is null
  where i.token = p_token
$$;

revoke all on function public.get_invite(uuid) from public;
grant execute on function public.get_invite(uuid) to anon, authenticated;
