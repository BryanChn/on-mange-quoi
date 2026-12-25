-- Signaler et retirer (décidé le 2026-12-24, avant le test fermé de Google Play) : la règle de
-- Google sur le contenu des utilisateurs demande de pouvoir signaler un contenu ou une personne,
-- et de bloquer quelqu'un. Dans un foyer privé, « bloquer » = le responsable retire le membre et
-- le code d'invitation change, pour qu'il ne revienne pas avec l'ancien.

-- ─── signalements ───────────────────────────────────────
-- Lus par le développeur dans le tableau de bord (clé service_role) et traités sous 48 h
-- (politique de confidentialité). Invisibles pour l'app : on signale, on ne relit pas.
create type public.report_reason as enum ('inapproprie', 'harcelement', 'spam', 'autre');
create type public.report_target as enum ('member', 'recipe');

create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  -- Le compte supprimé, son signalement reste (sans son nom) : il peut encore servir.
  reporter_id uuid references public.profiles (id) on delete set null,
  group_id    uuid not null references public.groups (id) on delete cascade,
  target_kind public.report_target not null,
  target_id   uuid not null,
  reason      public.report_reason not null,
  details     text check (details is null or char_length(details) <= 500),
  created_at  timestamptz not null default now(),
  handled_at  timestamptz
);

alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;

-- Une seule porte : vérifie que l'auteur est membre du foyer et que la cible en fait partie
-- (un membre du foyer, une recette de son carnet). 20 signalements par jour et par personne.
create function public.report_content(
  target_group_id uuid,
  kind public.report_target,
  target uuid,
  report_reason public.report_reason,
  report_details text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := (select auth.uid());
  clean_details text := nullif(btrim(report_details), '');
begin
  if caller_id is null or not public.is_group_member(target_group_id) then
    raise exception 'Groupe introuvable' using errcode = '42501';
  end if;

  if kind = 'member' and (
    target = caller_id
    or not exists (
      select 1 from public.group_members where group_id = target_group_id and profile_id = target
    )
  ) then
    raise exception 'Membre introuvable' using errcode = 'P0002', hint = 'target_not_found';
  end if;

  if kind = 'recipe' and not exists (
    select 1 from public.recipes where id = target and group_id = target_group_id
  ) then
    raise exception 'Recette introuvable' using errcode = 'P0002', hint = 'target_not_found';
  end if;

  if (
    select count(*) from public.reports
    where reporter_id = caller_id and created_at > now() - interval '1 day'
  ) >= 20 then
    raise exception 'Trop de signalements' using errcode = 'P0001', hint = 'too_many_reports';
  end if;

  insert into public.reports (reporter_id, group_id, target_kind, target_id, reason, details)
  values (caller_id, target_group_id, kind, target, report_reason, left(clean_details, 500));
end;
$$;

revoke execute on function public.report_content(uuid, public.report_target, uuid, public.report_reason, text) from public, anon;
grant execute on function public.report_content(uuid, public.report_target, uuid, public.report_reason, text) to authenticated;

-- ─── retirer un membre ──────────────────────────────────
-- Le responsable (owner) d'un foyer retire un membre : sa ligne de group_members disparaît
-- (cascade : ses réglages de ce foyer), ses plats et ses recettes restent au foyer, et le code
-- d'invitation change. Pas pour soi-même (« Quitter le foyer » existe), pas pour un repas à
-- plusieurs (son responsable retire déjà une personne).
create function public.remove_member(target_group_id uuid, member_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_id uuid := (select auth.uid());
begin
  if caller_id is null or not exists (
    select 1 from public.groups
    where id = target_group_id and owner_id = caller_id and kind = 'foyer'
  ) then
    raise exception 'Groupe introuvable ou vous n''en êtes pas l''owner' using errcode = '42501';
  end if;

  if member_id = caller_id then
    raise exception 'Pour partir, quittez le foyer' using errcode = 'P0001', hint = 'cannot_remove_self';
  end if;

  delete from public.group_members where group_id = target_group_id and profile_id = member_id;
  if not found then
    raise exception 'Membre introuvable' using errcode = 'P0002', hint = 'target_not_found';
  end if;

  -- L'ancien code ne fait plus entrer personne : le nouveau est renvoyé à l'app.
  return public.regenerate_invite_code(target_group_id);
end;
$$;

revoke execute on function public.remove_member(uuid, uuid) from public, anon;
grant execute on function public.remove_member(uuid, uuid) to authenticated;
