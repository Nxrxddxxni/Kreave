-- Kreave schema — Phase 0
-- All tables per CLAUDE.md. Monetary values stored in kobo (smallest NGN unit).

-- ── profiles (extends auth.users) ──
create table if not exists public.profiles (
  id uuid references auth.users (id) on delete cascade primary key,
  role text not null check (role in ('creator', 'brand')),
  display_name text,
  avatar_url text,
  bio text,
  location text,
  website text,
  created_at timestamptz not null default now()
);

-- ── creator-specific data ──
create table if not exists public.creator_profiles (
  id uuid references public.profiles (id) on delete cascade primary key,
  niche text[],
  min_rate_usd integer,
  max_rate_usd integer,
  is_available boolean not null default true,
  total_followers integer,
  avg_engagement_rate numeric(5, 2)
);

-- ── brand-specific data ──
create table if not exists public.brand_profiles (
  id uuid references public.profiles (id) on delete cascade primary key,
  company_name text,
  industry text,
  website text,
  verified boolean not null default false
);

-- ── connected social accounts (tokens are sensitive) ──
create table if not exists public.social_accounts (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid references public.profiles (id) on delete cascade not null,
  platform text not null check (platform in ('youtube', 'instagram', 'tiktok', 'x', 'facebook')),
  platform_user_id text,
  username text,
  access_token text,
  refresh_token text,
  token_expires_at timestamptz,
  followers integer,
  engagement_rate numeric(5, 2),
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  unique (creator_id, platform)
);

-- ── daily analytics snapshots ──
create table if not exists public.analytics_snapshots (
  id uuid primary key default gen_random_uuid(),
  social_account_id uuid references public.social_accounts (id) on delete cascade not null,
  snapshot_date date not null,
  followers integer,
  following integer,
  posts_count integer,
  avg_views integer,
  avg_likes integer,
  avg_comments integer,
  engagement_rate numeric(5, 2),
  created_at timestamptz not null default now(),
  unique (social_account_id, snapshot_date)
);

-- ── campaigns ──
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid references public.profiles (id) on delete cascade not null,
  title text,
  description text,
  budget_ngn integer, -- kobo
  deliverables text,
  platforms text[],
  status text not null default 'draft' check (status in ('draft', 'active', 'completed', 'cancelled')),
  deadline timestamptz,
  created_at timestamptz not null default now()
);

-- ── campaign applications / invites ──
create table if not exists public.campaign_collaborations (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.campaigns (id) on delete cascade not null,
  creator_id uuid references public.profiles (id) on delete cascade not null,
  status text not null default 'invited' check (status in ('invited', 'applied', 'accepted', 'rejected', 'completed')),
  agreed_rate_ngn integer, -- kobo
  creator_notes text,
  brand_notes text,
  created_at timestamptz not null default now(),
  unique (campaign_id, creator_id)
);

-- ── escrow transactions (Edge-Function writes only — no client writes) ──
create table if not exists public.escrow_transactions (
  id uuid primary key default gen_random_uuid(),
  collaboration_id uuid references public.campaign_collaborations (id) on delete cascade not null,
  brand_id uuid references public.profiles (id) on delete cascade not null,
  creator_id uuid references public.profiles (id) on delete cascade not null,
  amount_ngn integer not null, -- gross, kobo
  creator_amount_ngn integer not null, -- after platform fee, kobo
  platform_fee_ngn integer not null, -- Kreave fee, kobo
  paystack_reference text unique,
  paystack_transfer_code text,
  status text not null default 'pending' check (status in ('pending', 'funded', 'released', 'refunded', 'disputed')),
  funded_at timestamptz,
  released_at timestamptz,
  created_at timestamptz not null default now()
);

-- helpful lookup indexes
create index if not exists social_accounts_creator_idx on public.social_accounts (creator_id);
create index if not exists analytics_snapshots_account_idx on public.analytics_snapshots (social_account_id);
create index if not exists campaigns_brand_idx on public.campaigns (brand_id);
create index if not exists collaborations_campaign_idx on public.campaign_collaborations (campaign_id);
create index if not exists collaborations_creator_idx on public.campaign_collaborations (creator_id);
create index if not exists escrow_brand_idx on public.escrow_transactions (brand_id);
create index if not exists escrow_creator_idx on public.escrow_transactions (creator_id);
