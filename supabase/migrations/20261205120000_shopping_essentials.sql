-- Les indispensables retenus par le foyer (2026-11-30, retour d'usage). L'étoile était posée
-- sur la ligne : « Retirer les articles pris » rangeait le lait, et le lait rajouté la semaine
-- suivante (suggestion ou retapé) était une nouvelle ligne, sans étoile. L'étoile décrit « le
-- lait chez nous », pas « ce lait-là » : le foyer s'en souvient par nom, comme pour le rayon
-- (shopping_aisle_choices).

-- label_key : le nom normalisé par l'app (minuscules, sans accents), comme pour les rayons.
-- label : le nom tel qu'écrit la dernière fois, pour le proposer quand il manque à la liste.
create table public.shopping_essentials (
  group_id   uuid not null references public.groups (id) on delete cascade,
  label_key  varchar(80) not null check (length(trim(label_key)) > 0),
  label      varchar(80) not null check (length(trim(label)) > 0),
  created_at timestamptz not null default now(),
  primary key (group_id, label_key)
);

alter table public.shopping_essentials enable row level security;

-- Lecture par les membres du foyer ; écriture seulement par set_shopping_item_important.
revoke all on public.shopping_essentials from anon, authenticated;
grant select on public.shopping_essentials to authenticated;

create policy "shopping_essentials: visibles par les membres du foyer"
  on public.shopping_essentials for select
  to authenticated
  using (public.is_foyer_member(group_id));

-- Une seule porte pour l'étoile : sans elle, une ligne étoilée par un update direct ne serait
-- pas retenue par le foyer (deux vérités qui divergent). L'ajout garde is_important : l'app
-- le pose d'après les indispensables du foyer.
revoke update (is_important) on public.shopping_items from authenticated;

-- Étoiler ou non un article, et s'en souvenir pour ce nom, dans le foyer de l'article.
-- L'update de la ligne prévient aussi les autres membres (Realtime de shopping_items).
create function public.set_shopping_item_important(
  target_item_id uuid,
  important boolean,
  item_label_key text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  item_group_id uuid;
  item_label text;
begin
  select group_id, label into item_group_id, item_label
  from public.shopping_items where id = target_item_id;
  if item_group_id is null or not public.is_foyer_member(item_group_id) then
    raise exception 'Article introuvable' using errcode = '42501', hint = 'item_not_found';
  end if;
  if important is null then
    raise exception 'Valeur manquante' using errcode = '22023', hint = 'invalid_important';
  end if;
  if item_label_key is null or length(trim(item_label_key)) = 0 or length(item_label_key) > 80 then
    raise exception 'Nom invalide' using errcode = '22023', hint = 'invalid_label_key';
  end if;

  update public.shopping_items set is_important = important where id = target_item_id;

  if important then
    insert into public.shopping_essentials (group_id, label_key, label)
    values (item_group_id, item_label_key, item_label)
    on conflict (group_id, label_key) do update set label = excluded.label;
  else
    delete from public.shopping_essentials
    where group_id = item_group_id and label_key = item_label_key;
  end if;
end;
$$;

revoke execute on function public.set_shopping_item_important(uuid, boolean, text)
  from public, anon;
grant execute on function public.set_shopping_item_important(uuid, boolean, text)
  to authenticated;

-- Les étoiles déjà posées deviennent des indispensables du foyer. La normalisation suit celle
-- de l'app (normalizeLabel : sans accents, œ → oe, espaces resserrés, minuscules) ; pour un
-- même nom, le libellé le plus récent.
insert into public.shopping_essentials (group_id, label_key, label)
select distinct on (group_id, label_key) group_id, label_key, label
from (
  select
    group_id,
    label,
    created_at,
    lower(regexp_replace(trim(extensions.unaccent(replace(replace(label, 'œ', 'oe'), 'Œ', 'OE'))),
      '\s+', ' ', 'g')) as label_key
  from public.shopping_items
  where is_important
) as starred
order by group_id, label_key, created_at desc
on conflict do nothing;
