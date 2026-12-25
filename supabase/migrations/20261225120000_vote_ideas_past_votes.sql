-- Idée de vote et vote oublié (décidé le 2026-12-25, retour d'usage) : un vote resté ouvert
-- après son repas (celui du midi du 24/12, encore ouvert le 25) retenait l'idée de vote
-- pendant des jours. Il ne compte plus s'il est d'un autre jour, ou de midi après 15 h (comme
-- l'accueil, isMomentPast). La clôture reste manuelle : rien n'est clos à la place du foyer.
-- Seule la condition du vote ouvert change ; le reste de send_vote_ideas est identique.

create or replace function public.send_vote_ideas(reference_time timestamptz default now())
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
      -- Un vote ouvert pour un repas à venir : quelqu'un s'en occupe. Un vote d'un repas passé
      -- (un autre jour, ou midi après 15 h) resté ouvert ne retient plus l'idée :
      -- notify-vote-idea dit alors de le terminer.
      and not exists (
        select 1 from public.vote_sessions as s
        where s.group_id = g.id
          and s.status = 'open'
          and (s.created_at at time zone 'Europe/Paris')::date = paris_day
          and not (s.moment = 'midi' and paris_time >= time '15:00')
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
