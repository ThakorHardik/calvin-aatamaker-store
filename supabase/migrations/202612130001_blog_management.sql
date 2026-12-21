-- Blog Categories & Blog Posts for CALVIN AATAMAKER
-- Public can read active categories and published posts only.
-- Admin (public.is_admin()) can manage all categories and posts.

create table if not exists public.blog_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text,
  content text not null default '',
  cover_image_url text,
  cover_image_alt text,
  author_name text not null default 'CALVIN Editorial',
  category_id uuid references public.blog_categories(id) on delete set null,
  status text not null default 'draft' check (status in ('draft', 'published')),
  is_featured boolean not null default false,
  published_at timestamptz,
  reading_time_minutes integer not null default 3,
  seo_title text,
  seo_description text,
  og_image_url text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_blog_posts_status_published_at
  on public.blog_posts (status, published_at desc);

create index if not exists idx_blog_posts_category_id
  on public.blog_posts (category_id);

create index if not exists idx_blog_posts_featured
  on public.blog_posts (is_featured, status);

alter table public.blog_categories enable row level security;
alter table public.blog_posts enable row level security;

grant select on public.blog_categories, public.blog_posts to anon, authenticated;
grant insert, update, delete on public.blog_categories, public.blog_posts to authenticated;

-- Public read policies
drop policy if exists "Public read active blog categories" on public.blog_categories;
create policy "Public read active blog categories"
  on public.blog_categories
  for select
  to anon, authenticated
  using (is_active = true or public.is_admin());

drop policy if exists "Public read published blog posts" on public.blog_posts;
create policy "Public read published blog posts"
  on public.blog_posts
  for select
  to anon, authenticated
  using (status = 'published' or public.is_admin());

-- Admin write policies
drop policy if exists "Admin manage blog categories" on public.blog_categories;
create policy "Admin manage blog categories"
  on public.blog_categories
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admin manage blog posts" on public.blog_posts;
create policy "Admin manage blog posts"
  on public.blog_posts
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
