-- CB Sell In · turnado del back order (1-dic-2026, pedido del user: solo MOSTRAR el turno en el detalle, sin tocar los %).
-- Columnas de la tabla BO del Excel: «status turno», «fecha turno», «Gestion Turnos». Idempotente.
alter table public.vt_ventas add column if not exists turno_status text;
alter table public.vt_ventas add column if not exists turno_fecha date;
alter table public.vt_ventas add column if not exists turno_gestion text;

create or replace function public.vt_reemplazar_ventas(p_rows jsonb, p_generated_at timestamptz, p_detalle jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  delete from public.vt_ventas where true;
  insert into public.vt_ventas (documento, cliente, sku, tipo, unidades, fecha, mes, vendedor, fecha_factura, canal,
                                turno_status, turno_fecha, turno_gestion)
  select coalesce(r->>'documentoVentas', ''), r->>'cliente', r->>'sku', r->>'tipo', (r->>'unidades')::numeric,
         (r->>'fecha')::date, (r->>'mes')::int, coalesce(r->>'vendedor', ''), nullif(r->>'fechaFactura', '')::date,
         nullif(r->>'canal', ''), nullif(r->>'turnoStatus', ''), nullif(r->>'turnoFecha', '')::date, nullif(r->>'turnoGestion', '')
  from jsonb_array_elements(p_rows) r;
  get diagnostics n = row_count;
  insert into public.vt_ingestas (generated_at, filas, detalle) values (p_generated_at, n, p_detalle);
  return n;
end $$;
revoke all on function public.vt_reemplazar_ventas(jsonb, timestamptz, jsonb) from public, anon, authenticated;
grant execute on function public.vt_reemplazar_ventas(jsonb, timestamptz, jsonb) to service_role;
