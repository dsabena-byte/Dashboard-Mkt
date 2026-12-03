-- Plan de Comunicación (3-dic-2026, pedido del user): acciones (lanzamientos, campañas de marca, contenidos, promos, eventos)
-- y las piezas a producir para cada una. Se lee y escribe solo por la API con service role (RLS sin políticas). Idempotente.
create table if not exists public.com_acciones (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  tipo text not null default 'consideracion',
  categoria text,
  producto text,
  inicio date not null,
  fin date not null,
  prioridad text not null default 'media',
  responsable text,
  medios text[] not null default '{}',
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text
);

create table if not exists public.com_piezas (
  id uuid primary key default gen_random_uuid(),
  accion_id uuid not null references public.com_acciones(id) on delete cascade,
  nombre text not null,
  canal text not null,
  formato text,
  entrega date,
  salida date,
  responsable text,
  estado text not null default 'brief',
  prioridad text not null default 'media',
  link text,
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by text
);
create index if not exists com_piezas_accion on public.com_piezas (accion_id);

alter table public.com_acciones enable row level security;
alter table public.com_piezas enable row level security;
revoke all on public.com_acciones, public.com_piezas from anon, authenticated;
grant select, insert, update, delete on public.com_acciones, public.com_piezas to service_role;
