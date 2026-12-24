-- Foyer de démonstration du compte des vérificateurs de Google Play (omq.app+review@gmail.com).
-- À lancer une fois sur le projet de production, dans l'éditeur SQL de Supabase, APRÈS la
-- première connexion du compte dans l'app (c'est elle qui crée le compte : review-sign-in).
-- Passe par les mêmes portes que l'app : rôle authenticated, règles d'accès (RLS) actives.
-- Relancer ne fait rien de plus : un foyer « Foyer de démo » déjà présent n'est pas recréé.
-- Le nom de ce fichier ne commence pas par « test- » : npm run db:test ne le lance pas.

begin;

-- Le compte, créé par la première connexion.
select set_config('demo.uid', (select id::text from auth.users where email = 'omq.app+review@gmail.com'), true);

do $$
begin
  if nullif(current_setting('demo.uid', true), '') is null then
    raise exception 'Compte de démonstration introuvable : connecte-toi d''abord une fois avec omq.app+review@gmail.com dans l''app.';
  end if;
end;
$$;

set local role authenticated;
select set_config(
  'request.jwt.claims',
  json_build_object('sub', current_setting('demo.uid'), 'role', 'authenticated')::text,
  true
);

-- Son nom, s'il ne l'a pas encore choisi dans l'app.
insert into public.profiles (id, display_name)
values (current_setting('demo.uid')::uuid, 'Camille')
on conflict (id) do nothing;

do $$
declare
  demo_group_id uuid;
  demo_session_id uuid;
begin
  if exists (
    select 1 from public.groups as g
    join public.group_members as m on m.group_id = g.id
    where g.name = 'Foyer de démo' and m.profile_id = current_setting('demo.uid')::uuid
  ) then
    raise notice 'Le foyer de démo existe déjà : rien à faire.';
    return;
  end if;

  demo_group_id := (public.create_group('Foyer de démo')).id;

  -- Un vote du soir ouvert, avec trois plats.
  insert into public.vote_sessions (group_id, organizer_id, moment)
  values (demo_group_id, current_setting('demo.uid')::uuid, 'soir')
  returning id into demo_session_id;
  insert into public.proposals (session_id, name, proposed_by)
  select demo_session_id, dish, current_setting('demo.uid')::uuid
  from unnest(array['Bolognaise', 'Gratin dauphinois', 'Curry de pois chiches']) as dish;

  -- Une liste de courses rangée par rayon.
  insert into public.shopping_items (group_id, label, quantity, aisle)
  values
    (demo_group_id, 'Tomates', '6', 'fruits_legumes'),
    (demo_group_id, 'Pommes de terre', '1 kg', 'fruits_legumes'),
    (demo_group_id, 'Lait', '2', 'cremerie'),
    (demo_group_id, 'Gruyère râpé', '200 g', 'cremerie'),
    (demo_group_id, 'Pâtes', '500 g', 'epicerie_salee'),
    (demo_group_id, 'Pain', null, 'boulangerie');

  raise notice 'Foyer de démo créé : un vote du soir ouvert et six articles à acheter.';
end;
$$;

commit;
