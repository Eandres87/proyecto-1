-- =============================================================
--  BASE DE DATOS DE "DISFRACES PAME EN PAMA"
--  Copia TODO este archivo en Supabase -> SQL Editor -> New query
--  y presiona "Run". Antes, cambia el correo de la última línea.
-- =============================================================

-- 1. Tabla de disfraces
create table if not exists public.disfraces (
  id uuid primary key default gen_random_uuid(),
  creado_en timestamptz not null default now(),
  nombre text not null,
  categoria text not null default 'Otros',
  para text not null default 'Niños',
  tallas text,
  accesorios text[] not null default '{}',
  descripcion text,
  precio_venta integer check (precio_venta >= 0),
  precio_arriendo integer check (precio_arriendo >= 0),
  estado text not null default 'disponible'
    check (estado in ('disponible', 'arrendado', 'vendido')),
  fotos text[] not null default '{}'
);

-- 2. Lista de personas que pueden administrar la tienda
create table if not exists public.administradores (
  email text primary key
);

alter table public.disfraces enable row level security;
alter table public.administradores enable row level security;

-- ¿La persona conectada es administradora?
create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.administradores
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- 3. Permisos de la tabla: todos pueden ver, solo administradores modifican
drop policy if exists "Todos ven los disfraces" on public.disfraces;
create policy "Todos ven los disfraces" on public.disfraces
  for select using (true);

drop policy if exists "Admin agrega disfraces" on public.disfraces;
create policy "Admin agrega disfraces" on public.disfraces
  for insert to authenticated with check (public.es_admin());

drop policy if exists "Admin edita disfraces" on public.disfraces;
create policy "Admin edita disfraces" on public.disfraces
  for update to authenticated using (public.es_admin()) with check (public.es_admin());

drop policy if exists "Admin borra disfraces" on public.disfraces;
create policy "Admin borra disfraces" on public.disfraces
  for delete to authenticated using (public.es_admin());

-- Acceso a la tabla (los proyectos nuevos de Supabase no lo dan solos)
grant usage on schema public to anon, authenticated;
grant select on public.disfraces to anon, authenticated;
grant insert, update, delete on public.disfraces to authenticated;
grant execute on function public.es_admin() to anon, authenticated;

-- 4. Carpeta pública para las fotos
insert into storage.buckets (id, name, public)
values ('fotos', 'fotos', true)
on conflict (id) do update set public = true;

drop policy if exists "Admin ve fotos" on storage.objects;
create policy "Admin ve fotos" on storage.objects
  for select to authenticated using (bucket_id = 'fotos' and public.es_admin());

drop policy if exists "Admin sube fotos" on storage.objects;
create policy "Admin sube fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'fotos' and public.es_admin());

drop policy if exists "Admin cambia fotos" on storage.objects;
create policy "Admin cambia fotos" on storage.objects
  for update to authenticated using (bucket_id = 'fotos' and public.es_admin());

drop policy if exists "Admin borra fotos" on storage.objects;
create policy "Admin borra fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'fotos' and public.es_admin());

-- 5. >>> CAMBIA ESTE CORREO por el que usará tu mamá para entrar <<<
insert into public.administradores (email)
values ('correo-de-tu-mama@gmail.com')
on conflict do nothing;
