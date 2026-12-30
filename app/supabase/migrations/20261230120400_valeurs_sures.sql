-- Un gérant écrit directement dans ces colonnes : la base refuse elle-même les valeurs mal formées,
-- qui casseraient les pages communes à tous les restaurants.
create function prive.horaires_valides(h jsonb) returns boolean language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(h) is distinct from 'array' then false
    when jsonb_array_length(h) > 7 then false
    else not exists (
      select 1 from jsonb_array_elements(h) e
      where (jsonb_typeof(e) = 'object'
        and coalesce(e->>'jour', '') ~ '^[0-6]$' and jsonb_typeof(e->'jour') = 'number'
        and case when e ? 'ferme' then e->'ferme' = 'true'::jsonb
          else coalesce(e->>'ouverture', '') ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' and coalesce(e->>'fermeture', '') ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' end) is not true) end
$$;
-- Fonction pure, sans accès aux données : le droit d'appel par défaut suffit à qui écrit dans la table.
alter table public.restaurants add constraint horaires_valides check (prive.horaires_valides(horaires));
-- Seules nos propres images, jamais une adresse extérieure.
alter table public.restaurants add constraint photo_interne check (photo ~ '^/[A-Za-z0-9_-][A-Za-z0-9_./-]*$' and photo !~ '\.\.');
alter table public.plats add constraint photo_interne check (photo ~ '^/[A-Za-z0-9_-][A-Za-z0-9_./-]*$' and photo !~ '\.\.');
