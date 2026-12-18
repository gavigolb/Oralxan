-- Supabase SQL Editor терезесіне толық көшіріп, Run басыңыз.
create table if not exists public.wishes (
  id uuid primary key,
  name text not null,
  wish text not null,
  image_path text not null,
  approved boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.wishes enable row level security;
-- Барлық сұраулар серверлік функциялар арқылы service-role кілтімен орындалады.
-- Клиент браузеріне service-role кілтін ЕШҚАШАН қоймаңыз.
create policy "No direct anon access" on public.wishes
  for all to anon using (false) with check (false);
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('wish-photos','wish-photos',false,4194304,array['image/jpeg'])
on conflict (id) do update set public=false,file_size_limit=4194304,allowed_mime_types=array['image/jpeg'];
