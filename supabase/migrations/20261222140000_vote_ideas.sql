-- Idée de vote (décidé le 2026-12-22) : à 11 h et à 18 h (heure de Paris), si personne n'a
-- lancé de vote pour ce repas, le foyer reçoit « On mange quoi ce soir ? Personne n'a encore
-- lancé le vote. » ; le toucher ouvre le foyer, pastille midi ou soir déjà choisie par l'heure.
-- C'est la seule notification qui part sans que personne n'ait rien fait : elle a son propre
-- interrupteur, et seuls les foyers actifs la reçoivent (un vote lancé ces 14 derniers
-- jours), pour ne pas relancer chaque jour quelqu'un qui a arrêté de se servir de l'app.

-- ─── le réglage ─────────────────────────────────────────
alter table public.notification_settings
  add column vote_ideas boolean not null default true;

grant insert (vote_ideas), update (vote_ideas) on public.notification_settings to authenticated;

-- ─── une fois par foyer, par jour et par repas ───────────
create table public.vote_ideas_sent (
  group_id uuid not null references public.groups (id) on delete cascade,
  day      date not null,
  moment   public.meal_moment not null,
  primary key (group_id, day, moment)
);

-- RLS sans politique + aucun droit : invisible pour l'app.
alter table public.vote_ideas_sent enable row level security;
revoke all on public.vote_ideas_sent from anon, authenticated;

-- ─── l'envoi ────────────────────────────────────────────
-- Toutes les 10 min, mais seulement entre 11 h et 11 h 30 (midi) et entre 18 h et 18 h 30
-- (soir) : la demi-heure couvre un passage de pg_cron manqué. Rien si un vote est ouvert
-- dans le foyer, ou si un vote de ce repas a déjà été lancé aujourd'hui (ouvert ou décidé).
create function public.send_vote_ideas(reference_time timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  paris_now  timestamp := reference_time at time zone 'Europe/Paris';
  paris_day  date := paris_now::date;
  paris_time time := paris_now::time;
  meal       public.meal_moment;
  idea       record;
  sent_count integer := 0;
begin
  -- La table ne sert qu'à éviter un doublon le jour même.
  delete from public.vote_ideas_sent where day < paris_day - 7;

  meal := case
    when paris_time >= time '11:00' and paris_time < time '11:30' then 'midi'::public.meal_moment
    when paris_time >= time '18:00' and paris_time < time '18:30' then 'soir'::public.meal_moment
  end;
  if meal is null then
    return 0;
  end if;

  for idea in
    insert into public.vote_ideas_sent (group_id, day, moment)
    select g.id, paris_day, meal
    from public.groups as g
    where g.kind = 'foyer'
      and exists (
        select 1 from public.vote_sessions as s
        where s.group_id = g.id and s.created_at > reference_time - interval '14 days'
      )
      and not exists (
        select 1 from public.vote_sessions as s
        where s.group_id = g.id and s.status = 'open'
      )
      and not exists (
        select 1 from public.vote_sessions as s
        where s.group_id = g.id
          and s.moment = meal
          and (s.created_at at time zone 'Europe/Paris')::date = paris_day
      )
    on conflict do nothing
    returning group_id
  loop
    perform public.call_edge_function(
      'notify-vote-idea',
      jsonb_build_object('group_id', idea.group_id, 'moment', meal)
    );
    sent_count := sent_count + 1;
  end loop;

  return sent_count;
end;
$$;

revoke execute on function public.send_vote_ideas(timestamptz) from public, anon, authenticated;
grant execute on function public.send_vote_ideas(timestamptz) to service_role;

select cron.schedule(
  'vote-ideas',
  '*/10 * * * *',
  $$ select public.send_vote_ideas() $$
);
