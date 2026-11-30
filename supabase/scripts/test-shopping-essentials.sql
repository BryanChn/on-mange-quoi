-- Scénarios des indispensables du foyer : set_shopping_item_important et shopping_essentials
-- (10 cas). Transaction annulée à la fin : la base n'est pas modifiée.
-- Lancer (Supabase local démarré) :
--   docker exec -i supabase_db_on-mange-quoi psql -U postgres -tA < supabase/scripts/test-shopping-essentials.sql

\set QUIET on
\set ON_ERROR_STOP off
begin;
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),('00000000-0000-0000-0000-00000000000c');
insert into public.profiles (id, display_name) values ('00000000-0000-0000-0000-00000000000a','Bryan'),('00000000-0000-0000-0000-00000000000b','Maman'),('00000000-0000-0000-0000-00000000000c','Tonton');
set local role authenticated;

-- Bryan crée le foyer, Maman le rejoint, Bryan ajoute « Lait ».
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select set_config('test.gid', (public.create_group('Famille')).id::text, true) \g /dev/null
select set_config('test.code', invite_code, true) from public.groups \g /dev/null
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select public.join_group(current_setting('test.code')) \g /dev/null
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
with i as (insert into public.shopping_items (group_id, label) values (current_setting('test.gid')::uuid, 'Lait') returning id)
select set_config('test.item', id::text, true) from i \g /dev/null

\echo '=== une seule porte pour l étoile'
\echo ' 1. Bryan étoile par update direct   (attendu : refus de droit)'
savepoint t; update public.shopping_items set is_important = true; rollback to t;
select public.set_shopping_item_important(current_setting('test.item')::uuid, true, 'lait') \g /dev/null
select ' 2. Bryan étoile par la fonction -> ligne : ' || is_important || '   (attendu : true)' from public.shopping_items;
select ' 3. Le foyer retient : ' || string_agg(label_key || ' / ' || label, ', ') || '   (attendu : lait / Lait)' from public.shopping_essentials;
select public.set_shopping_item_important(current_setting('test.item')::uuid, true, 'lait') \g /dev/null
select ' 4. Étoilé deux fois -> ' || count(*) || ' souvenir   (attendu : 1)' from public.shopping_essentials;

\echo '=== qui voit quoi'
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select ' 5. Maman voit ' || count(*) || ' indispensable   (attendu : 1)' from public.shopping_essentials;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}';
select ' 6. Tonton (hors foyer) voit ' || count(*) || ' indispensable   (attendu : 0)' from public.shopping_essentials;
\echo ' 7. Tonton étoile l article du foyer   (attendu : refus item_not_found)'
savepoint t; select public.set_shopping_item_important(current_setting('test.item')::uuid, false, 'lait'); rollback to t;
\echo ' 8. Tonton écrit dans shopping_essentials   (attendu : refus de droit)'
savepoint t; insert into public.shopping_essentials (group_id, label_key, label) values (current_setting('test.gid')::uuid, 'biere', 'Bière'); rollback to t;

\echo '=== retirer l étoile, nom invalide'
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
\echo ' 9. Maman étoile avec un nom vide   (attendu : refus invalid_label_key)'
savepoint t; select public.set_shopping_item_important(current_setting('test.item')::uuid, true, '  '); rollback to t;
select public.set_shopping_item_important(current_setting('test.item')::uuid, false, 'lait') \g /dev/null
select '10. Maman retire l étoile -> ligne : ' || (select is_important from public.shopping_items)
       || ', souvenirs : ' || (select count(*) from public.shopping_essentials) || '   (attendu : false, 0)';
rollback;
