-- Proyección de Salud de Marca: agregados mensuales de impacto de marketing (propio) y competencia.
-- Solo lectura; la llama el tablero /salud-marca con la service key.
create or replace function public.sm_impacto_marketing()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
with meses(n, i) as (
  select * from unnest(array['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']) with ordinality
),
cat_norm as (
  select 'Lavado' k, 'Lavado' v union all select 'Refrigeración', 'Refrigeración' union all select 'Cocción', 'Cocción'
),
meta as (
  select make_date(split_part(m.mes, ' ', 2)::int, me.i::int, 1) mes,
         coalesce(c.v, 'Brand') cat,
         sum(coalesce(reactions,0) + coalesce(comments,0) + 2 * (coalesce(shares,0) + coalesce(saves,0))) iq,
         sum(coalesce(video_p100,0)) v100, sum(coalesce(video_p50,0)) v50
  from meta_paid_creatives m
  join meses me on me.n = lower(split_part(m.mes, ' ', 1))
  left join cat_norm c on c.k = m.categoria
  where split_part(m.mes, ' ', 2) ~ '^\d{4}$'
  group by 1, 2
),
dv as (
  select mes, coalesce(c.v, 'Brand') cat, 0::numeric iq, sum(coalesce(q100,0)) v100, sum(coalesce(q50,0)) v50
  from dv360_creatives d left join cat_norm c on c.k = d.categoria
  group by 1, 2
),
tt as (
  select date_trunc('month', fecha)::date mes,
         case when campaign_name ~* '(lavad|lavarrop|secarrop|mickey)' then 'Lavado'
              when campaign_name ~* '(refri|heladera)' then 'Refrigeración'
              when campaign_name ~* '(cocci|cocina)' then 'Cocción'
              else 'Brand' end cat,
         sum(coalesce(likes,0) + coalesce(comments,0) + 2 * coalesce(shares,0)) iq,
         sum(coalesce(video_p100,0)) v100, sum(coalesce(video_p50,0)) v50
  from tiktok_creatives where campaign_name !~* 'borrar'
  group by 1, 2
),
paid as (
  select 'meta' f, * from meta union all select 'dv360', * from dv union all select 'tiktok', * from tt
),
org as (
  select date_trunc('month', fecha_post)::date mes,
         sum(coalesce(likes,0) + coalesce(comments,0) + 2 * (coalesce(shares,0) + coalesce(saved,0))) iq
  from meta_posts group by 1
),
soe as (
  select date_trunc('month', fecha)::date mes, marca, sum(coalesce(likes,0) + coalesce(comentarios,0)) i, count(*) n
  from social_posts group by 1, 2
)
select jsonb_build_object(
  'paid', (select coalesce(jsonb_agg(jsonb_build_object('mes', mes, 'cat', cat, 'f', f, 'iq', iq, 'v100', v100, 'v50', v50)), '[]') from paid),
  'org', (select coalesce(jsonb_agg(jsonb_build_object('mes', mes, 'iq', iq)), '[]') from org),
  'sos', (select coalesce(jsonb_agg(jsonb_build_object('mes', mes, 'cat', categoria, 'marca', marca, 'share', share_pct)), '[]') from vw_share_of_search),
  'soe', (select coalesce(jsonb_agg(jsonb_build_object('mes', mes, 'marca', marca, 'i', i, 'n', n)), '[]') from soe),
  'ads', (select coalesce(jsonb_agg(jsonb_build_object('marca', marca, 'own', own, 'activos', jsonb_array_length(coalesce(ads, '[]'::jsonb)))), '[]') from competitor_ads_snapshot)
);
$$;

revoke all on function public.sm_impacto_marketing() from public, anon, authenticated;
grant execute on function public.sm_impacto_marketing() to authenticated, service_role;
