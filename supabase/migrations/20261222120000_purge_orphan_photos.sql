-- Photos orphelines : un fichier que plus aucune ligne ne référence. La base ne peut pas
-- effacer un fichier elle-même (seule l'API Storage le fait) : quand un foyer est supprimé,
-- la cascade efface ses recettes mais laisse leurs photos dans le stockage. Idem pour un
-- envoi abandonné, ou un retrait de recette dont l'effacement du fichier a échoué côté app.
-- La politique de confidentialité promet leur effacement : chaque nuit, pg_cron appelle
-- purge-photos, qui lit cette liste et efface les fichiers avec la clé service_role.

-- ─── orphan_photos ───────────────────────────────────────
-- Un jour de délai : l'app envoie la photo d'une recette puis enregistre son chemin
-- (photo-storage.ts) ; entre les deux, le fichier n'est encore référencé par personne.
-- Les photos des recettes de base (base/…) sont hors champ : envoyées et retirées par les
-- migrations, parfois avant la recette qui les référence.
create function public.orphan_photos(
  reference_time timestamptz default now(),
  max_count integer default 1000
)
returns table (bucket_id text, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select o.bucket_id, o.name
  from storage.objects o
  where o.created_at < reference_time - interval '1 day'
    and (
      (
        o.bucket_id = 'recipe-photos'
        and o.name not like 'base/%'
        and not exists (select 1 from public.recipes r where r.photo_path = o.name)
      )
      or (
        o.bucket_id = 'avatars'
        and not exists (select 1 from public.profiles p where p.photo_path = o.name)
      )
    )
  order by o.created_at
  limit max_count;
$$;

-- Réservée à purge-photos (service_role) : la liste traverse tous les foyers.
revoke execute on function public.orphan_photos(timestamptz, integer) from public, anon, authenticated;
grant execute on function public.orphan_photos(timestamptz, integer) to service_role;

-- ─── passage planifié ────────────────────────────────────
-- Chaque nuit à 3 h 30 (UTC). Sans Vault configuré, call_edge_function ne fait rien (base locale).
select cron.schedule(
  'purge-photos',
  '30 3 * * *',
  $$ select public.call_edge_function('purge-photos', '{}'::jsonb) $$
);
