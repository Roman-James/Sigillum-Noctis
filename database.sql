-- Zet dit in de SQL Editor van Supabase en klik op Run. Nog een keer draaien kan geen kwaad.
-- KIES-EEN-CODE: het geheime woord waarmee je op de laptop sigils kunt weghalen.

create table if not exists public.sigils (
  id bigint generated always as identity primary key,
  naam text not null,
  soort text not null,
  beeld text not null,
  sleutel uuid not null unique,
  gemaakt timestamptz not null default now()
);
-- Hoe vaak de maker hem vanaf de telefoon laat opgloeien
alter table public.sigils add column if not exists gloei int not null default 0;
alter table public.sigils add column if not exists gloei_op timestamptz;
create table if not exists public.beheer (code text not null);
-- Dicht voor iedereen: de site komt er alleen bij via de functies hieronder.
alter table public.sigils enable row level security;
alter table public.beheer enable row level security;
revoke all on public.sigils, public.beheer from public, anon, authenticated;

truncate public.beheer;
insert into public.beheer (code) values ('KIES-EEN-CODE');
-- Met deze rij kan iedereen die het scherm op een laptop opent sigils weghalen. Laat hem weg als je dat niet wilt.
insert into public.beheer (code) values ('elke-laptop');

create or replace function public.sigil_stuur(p_naam text, p_soort text, p_beeld text, p_sleutel uuid)
returns bigint language plpgsql volatile security definer set search_path = '' as $$
declare nieuw bigint;
begin
  if p_soort is null or p_soort not in ('gloei', 'foto') then raise exception 'soort klopt niet'; end if;
  if p_beeld is null or length(p_beeld) > 1200000
     or p_beeld !~ '^data:image/(png|jpeg);base64,[A-Za-z0-9+/]+=*$' then raise exception 'beeld klopt niet'; end if;
  if (select count(*) from public.sigils) >= 600 then raise exception 'het is vol'; end if;
  insert into public.sigils (naam, soort, beeld, sleutel)
    values (left(trim(coalesce(p_naam, '')), 24), p_soort, p_beeld, p_sleutel)
    on conflict (sleutel) do nothing;
  select id into nieuw from public.sigils where sleutel = p_sleutel;
  return nieuw;
end $$;

create or replace function public.sigil_lijst()
returns json language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object('id', id, 'naam', naam, 'soort', soort, 'g', gloei) order by id), '[]'::json) from public.sigils
$$;

create or replace function public.sigil_beeld(p_id bigint)
returns text language sql stable security definer set search_path = '' as $$
  select beeld from public.sigils where id = p_id
$$;

-- Weghalen kan met de geheime code, of met de sleutel die alleen de maker op de telefoon heeft.
create or replace function public.sigil_weg(p_id bigint, p_geheim text)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  if exists (select 1 from public.beheer where code = p_geheim)
     or exists (select 1 from public.sigils where id = p_id and sleutel::text = p_geheim) then
    delete from public.sigils where id = p_id;
    return true;
  end if;
  return false;
end $$;

create or replace function public.sigil_gloei(p_sleutel uuid)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.sigils set gloei = gloei + 1, gloei_op = now()
    where sleutel = p_sleutel and (gloei_op is null or gloei_op < now() - interval '4 seconds');
  return found;
end $$;

revoke execute on function public.sigil_stuur(text, text, text, uuid), public.sigil_lijst(), public.sigil_beeld(bigint), public.sigil_weg(bigint, text), public.sigil_gloei(uuid) from public;
grant execute on function public.sigil_stuur(text, text, text, uuid), public.sigil_lijst(), public.sigil_beeld(bigint), public.sigil_weg(bigint, text), public.sigil_gloei(uuid) to anon, authenticated;
notify pgrst, 'reload schema';
