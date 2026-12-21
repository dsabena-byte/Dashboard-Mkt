-- Proceso Estratégico editable sin deploy: cambios a un módulo de la guía (lib/guia/*.ts).
-- Una fila por módulo editado; `data` = solo los campos editados. Sin fila = el texto del código.
create table if not exists public.guia_modulos (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);
alter table public.guia_modulos enable row level security;
grant select, insert, update, delete on public.guia_modulos to service_role;
