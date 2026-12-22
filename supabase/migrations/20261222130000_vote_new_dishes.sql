-- Votes du foyer : « nouveaux plats » et rappel calé sur l'heure du repas (décidé le
-- 2026-12-22). Retour d'usage : une fois qu'on a voté, on ne sait jamais si un plat est
-- arrivé après nous, et le rappel partait 1 h après le lancement, parfois 6 h avant le repas.
-- Remplace la décision du 2026-11-20 « pas de notification pour les plats proposés » :
-- une seule notification par vote et par personne, jamais une par plat.

-- ─── nouveaux plats : la file d'attente ──────────────────
-- Une ligne par vote du foyer qui a reçu un plat depuis le dernier envoi ; since = l'heure
-- du premier de ces plats. Une table à part plutôt qu'une colonne de vote_sessions : écrire
-- dans vote_sessions à chaque plat réveillerait le temps réel de tous les écrans de vote.
create table public.vote_new_dishes_pending (
  session_id uuid primary key references public.vote_sessions (id) on delete cascade,
  since      timestamptz not null
);

-- Qui a déjà reçu « nouveaux plats » pour ce vote : au plus une fois par personne.
create table public.vote_new_dish_notices (
  session_id uuid not null references public.vote_sessions (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  sent_at    timestamptz not null default now(),
  primary key (session_id, profile_id)
);

-- RLS sans politique + aucun droit : invisibles pour l'app. Seuls pg_cron et la clé
-- service_role (notify-vote) y accèdent.
alter table public.vote_new_dishes_pending enable row level security;
alter table public.vote_new_dish_notices enable row level security;
revoke all on public.vote_new_dishes_pending from anon, authenticated;
revoke all on public.vote_new_dish_notices from anon, authenticated;

-- Un plat proposé dans un vote ouvert du foyer : le vote entre dans la file. Les repas à
-- plusieurs ont déjà leur résumé (meal_digest) : pas de doublon.
create function public.queue_new_dish()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.vote_new_dishes_pending (session_id, since)
  select new.session_id, new.created_at
  from public.vote_sessions as s
  join public.groups as g on g.id = s.group_id
  where s.id = new.session_id and s.status = 'open' and g.kind = 'foyer'
  on conflict (session_id) do nothing;
  return null;
end;
$$;

revoke execute on function public.queue_new_dish() from public, anon, authenticated;

create trigger proposals_queue_new_dish
  after insert on public.proposals
  for each row execute function public.queue_new_dish();

-- ─── nouveaux plats : l'envoi ────────────────────────────
-- 10 min après le premier plat (une rafale de propositions = une notification), entre 8 h
-- et 22 h (heure de Paris) : la nuit, la file attend le matin. notify-vote choisit qui
-- prévenir (ceux qui avaient participé avant ces plats, pas encore prévenus pour ce vote).
create function public.send_new_dish_notices(reference_time timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  paris_time time := (reference_time at time zone 'Europe/Paris')::time;
  queued record;
  sent_count integer := 0;
begin
  -- Un vote clôturé n'a plus rien à annoncer.
  delete from public.vote_new_dishes_pending as p
  using public.vote_sessions as s
  where s.id = p.session_id and s.status <> 'open';

  if paris_time < time '08:00' or paris_time >= time '22:00' then
    return 0;
  end if;

  for queued in
    delete from public.vote_new_dishes_pending
    where since <= reference_time - interval '10 minutes'
    returning session_id, since
  loop
    perform public.call_edge_function(
      'notify-vote',
      jsonb_build_object('session_id', queued.session_id, 'event', 'new_dishes', 'since', queued.since)
    );
    sent_count := sent_count + 1;
  end loop;

  return sent_count;
end;
$$;

revoke execute on function public.send_new_dish_notices(timestamptz) from public, anon, authenticated;
grant execute on function public.send_new_dish_notices(timestamptz) to service_role;

select cron.schedule(
  'vote-new-dishes',
  '*/5 * * * *',
  $$ select public.send_new_dish_notices() $$
);

-- ─── rappel unique : à l'approche du repas ───────────────
-- Vote du foyer : 11 h pour midi, 18 h pour le soir (heure de Paris), le jour du lancement.
-- Lancé moins d'une heure avant : 30 min après le lancement. Au-delà de 2 h de retard
-- (pg_cron arrêté), plus de rappel : il arriverait après le repas.
create function public.vote_reminder_due_at(launched_at timestamptz, moment public.meal_moment)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select case
    when launched_at <= meal_hour - interval '1 hour' then meal_hour
    else launched_at + interval '30 minutes'
  end
  from (
    select (
      (launched_at at time zone 'Europe/Paris')::date
      + case when moment = 'midi' then time '11:00' else time '18:00' end
    ) at time zone 'Europe/Paris' as meal_hour
  ) as meal;
$$;

revoke execute on function public.vote_reminder_due_at(timestamptz, public.meal_moment) from public, anon, authenticated;

-- Même fonction qu'avant (meal_modes), deux changements pour le foyer : l'heure (ci-dessus)
-- et la cible, ceux qui n'ont pas voté (proposer un plat ne suffit plus : le plat proposé
-- n'est pas encore un vote). Les repas à plusieurs gardent leur règle : 1 h après le
-- lancement, ceux qui n'ont ni proposé ni voté.
create or replace function public.send_vote_reminders(reference_time timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  paris_time time := (reference_time at time zone 'Europe/Paris')::time;
  reminded_session_id uuid;
  reminded_count integer := 0;
begin
  if paris_time < time '10:00' or paris_time >= time '21:00' then
    return 0;
  end if;

  for reminded_session_id in
    update public.vote_sessions as s
    set reminder_sent_at = reference_time
    where s.status = 'open'
      and s.reminder_sent_at is null
      and (
        (
          s.moment is null
          and s.created_at <= reference_time - interval '1 hour'
          and s.created_at > reference_time - interval '3 hours'
        )
        or (
          s.moment is not null
          and reference_time >= public.vote_reminder_due_at(s.created_at, s.moment)
          and reference_time < public.vote_reminder_due_at(s.created_at, s.moment) + interval '2 hours'
        )
      )
      -- Un seul rappel par groupe : aucun autre vote du groupe déjà relancé, et celui-ci
      -- est le premier ouvert (un repas « maison » a plusieurs votes ouverts).
      and not exists (
        select 1 from public.vote_sessions as o
        where o.group_id = s.group_id and o.id <> s.id and o.reminder_sent_at is not null
          and o.status = 'open'
      )
      and s.id = (
        select o.id from public.vote_sessions as o
        where o.group_id = s.group_id and o.status = 'open'
        order by o.created_at, o.id
        limit 1
      )
      and exists (
        select 1
        from public.group_members as m
        where m.group_id = s.group_id
          and m.profile_id is distinct from s.organizer_id
          and (
            s.moment is not null
            or not exists (
              select 1 from public.proposals as p
              where p.session_id = s.id and p.proposed_by = m.profile_id
            )
          )
          and not exists (
            select 1
            from public.votes as v
            join public.proposals as p on p.id = v.proposal_id
            where p.session_id = s.id and v.profile_id = m.profile_id
          )
      )
    returning s.id
  loop
    perform public.call_edge_function(
      'notify-vote',
      jsonb_build_object('session_id', reminded_session_id, 'event', 'reminder')
    );
    reminded_count := reminded_count + 1;
  end loop;

  return reminded_count;
end;
$$;
