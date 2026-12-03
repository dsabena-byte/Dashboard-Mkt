-- Plan de Comunicación (3-dic-2026, pedido del user): foto chiquita por acción (lanzamientos). URL pública del bucket contenido-uploads.
alter table public.com_acciones add column if not exists imagen text;
