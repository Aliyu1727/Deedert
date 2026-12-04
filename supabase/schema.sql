-- Run in Supabase SQL editor. Create admin accounts in Authentication first,
-- then assign the admin role with: insert into public.profiles(id,role)
-- values ('AUTH-USER-UUID','admin') on conflict (id) do update set role='admin';
create extension if not exists pgcrypto;
create table if not exists public.profiles(id uuid primary key references auth.users(id) on delete cascade,role text not null default 'customer' check(role in('admin','editor','customer')),created_at timestamptz not null default now());
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.profiles where id=auth.uid() and role in('admin','editor')) $$;
create table if not exists public.products(id uuid primary key default gen_random_uuid(),name text not null,brand text,model text,category text,condition text,processor text,ram text,storage text,screen text,price numeric,availability text not null default 'Available',image_url text,images text[] not null default '{}',description text,is_active boolean not null default true,created_at timestamptz not null default now(),updated_at timestamptz);
create table if not exists public.services(id uuid primary key default gen_random_uuid(),name text not null,category text,description text not null,price numeric,availability text not null default 'Available',image_url text,icon text,is_active boolean not null default true,created_at timestamptz not null default now(),updated_at timestamptz);
create table if not exists public.news(id uuid primary key default gen_random_uuid(),title text not null,category text,excerpt text,content text,image_url text,is_published boolean not null default false,published_at timestamptz,created_at timestamptz not null default now(),updated_at timestamptz);
create table if not exists public.gallery(id uuid primary key default gen_random_uuid(),title text,category text,image_url text not null,description text,created_at timestamptz not null default now());
create table if not exists public.files(id uuid primary key default gen_random_uuid(),filename text not null,storage_path text not null,content_type text,size_bytes bigint,created_at timestamptz not null default now());
create table if not exists public.messages(id uuid primary key default gen_random_uuid(),name text not null,email text not null,message text not null,created_at timestamptz not null default now());
create table if not exists public.service_requests(id uuid primary key default gen_random_uuid(),name text,email text,phone text,service_name text not null,message text,created_at timestamptz not null default now());
create table if not exists public.settings(key text primary key,value text not null default '',is_private boolean not null default false,updated_at timestamptz not null default now());
insert into public.settings(key,value,is_private) values
('business_name','Deedert_Tech',false),('homepage_title','Your trusted partner for computer sales, repairs & maintenance.',false),('homepage_description','Quality computers and thoughtful technical support to keep you working, learning and moving forward.',false),('whatsapp_number','',false),('phone','',false),('email','hello@deedert.tech',false),('address','',false),('hours','Monday – Saturday · 9:00am – 6:00pm',false),('primary_color','#2862d5',false),('secondary_color','#f47a32',false),('banner_url','',false),('logo_url','',false),('bank_name','',true),('account_name','',true),('account_number','',true),('payment_instructions','',true)
on conflict(key) do nothing;
alter table public.profiles enable row level security;
alter table public.products enable row level security; alter table public.services enable row level security; alter table public.news enable row level security; alter table public.gallery enable row level security; alter table public.files enable row level security; alter table public.messages enable row level security; alter table public.service_requests enable row level security; alter table public.settings enable row level security;
-- Let authenticated users read only their own profile so the admin dashboard
-- can check the role before rendering. Other profile access remains admin-only.
grant select on public.profiles to authenticated;
create policy "users read own profile" on public.profiles for select to authenticated using(id=auth.uid());
create policy "admins manage profiles" on public.profiles for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "public read active products" on public.products for select to anon,authenticated using(is_active or public.is_admin());
create policy "admins manage products" on public.products for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "public read active services" on public.services for select to anon,authenticated using(is_active or public.is_admin());
create policy "admins manage services" on public.services for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "public read published news" on public.news for select to anon,authenticated using(is_published or public.is_admin());
create policy "admins manage news" on public.news for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "public read gallery" on public.gallery for select to anon,authenticated using(true);
create policy "admins manage gallery" on public.gallery for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "admins manage files" on public.files for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "anonymous submit messages" on public.messages for insert to anon,authenticated with check(length(name) between 1 and 150 and length(email) between 3 and 254 and length(message) between 1 and 8000);
create policy "admins read and delete messages" on public.messages for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "anonymous submit service requests" on public.service_requests for insert to anon,authenticated with check(length(service_name) between 1 and 200 and (message is null or length(message)<8000));
create policy "admins manage requests" on public.service_requests for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "public read public settings" on public.settings for select to anon,authenticated using(not is_private or public.is_admin());
create policy "admins manage settings" on public.settings for all to authenticated using(public.is_admin()) with check(public.is_admin());
-- Storage buckets: public imagery; private files. Run once.
insert into storage.buckets(id,name,public) values('product-images','product-images',true),('service-images','service-images',true),('gallery','gallery',true),('company-files','company-files',false) on conflict(id) do nothing;
create policy "public view website images" on storage.objects for select to anon,authenticated using(bucket_id in('product-images','service-images','gallery'));
create policy "admins upload website images" on storage.objects for insert to authenticated with check(public.is_admin() and bucket_id in('product-images','service-images','gallery','company-files'));
create policy "admins update website images" on storage.objects for update to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "admins delete website images" on storage.objects for delete to authenticated using(public.is_admin());
