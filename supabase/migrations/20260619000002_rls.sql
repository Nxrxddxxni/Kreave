-- Kreave RLS — Phase 0
-- RLS enabled on every table. Edge Functions use the service role, which
-- bypasses RLS, so escrow writes never need a client-facing policy.

alter table public.profiles enable row level security;
alter table public.creator_profiles enable row level security;
alter table public.brand_profiles enable row level security;
alter table public.social_accounts enable row level security;
alter table public.analytics_snapshots enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_collaborations enable row level security;
alter table public.escrow_transactions enable row level security;

-- ── profiles: read all, write own ──
create policy "profiles_select_all" on public.profiles
  for select using (true);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- ── creator_profiles: public read, owner write ──
create policy "creator_profiles_select_all" on public.creator_profiles
  for select using (true);
create policy "creator_profiles_insert_own" on public.creator_profiles
  for insert with check (auth.uid() = id);
create policy "creator_profiles_update_own" on public.creator_profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- ── brand_profiles: public read, owner write ──
create policy "brand_profiles_select_all" on public.brand_profiles
  for select using (true);
create policy "brand_profiles_insert_own" on public.brand_profiles
  for insert with check (auth.uid() = id);
create policy "brand_profiles_update_own" on public.brand_profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- ── social_accounts: owner read/write only (tokens are sensitive) ──
create policy "social_accounts_all_own" on public.social_accounts
  for all using (auth.uid() = creator_id) with check (auth.uid() = creator_id);

-- ── analytics_snapshots: owner read only ──
create policy "analytics_select_own" on public.analytics_snapshots
  for select using (
    exists (
      select 1 from public.social_accounts sa
      where sa.id = analytics_snapshots.social_account_id
        and sa.creator_id = auth.uid()
    )
  );

-- ── campaigns: brand owns; creators read active ──
create policy "campaigns_select" on public.campaigns
  for select using (brand_id = auth.uid() or status = 'active');
create policy "campaigns_insert_own" on public.campaigns
  for insert with check (brand_id = auth.uid());
create policy "campaigns_update_own" on public.campaigns
  for update using (brand_id = auth.uid()) with check (brand_id = auth.uid());
create policy "campaigns_delete_own" on public.campaigns
  for delete using (brand_id = auth.uid());

-- ── campaign_collaborations: brand + assigned creator read; brand creates; creator/brand update ──
create policy "collaborations_select" on public.campaign_collaborations
  for select using (
    creator_id = auth.uid()
    or exists (
      select 1 from public.campaigns c
      where c.id = campaign_collaborations.campaign_id
        and c.brand_id = auth.uid()
    )
  );
create policy "collaborations_insert_brand" on public.campaign_collaborations
  for insert with check (
    exists (
      select 1 from public.campaigns c
      where c.id = campaign_collaborations.campaign_id
        and c.brand_id = auth.uid()
    )
  );
create policy "collaborations_update" on public.campaign_collaborations
  for update using (
    creator_id = auth.uid()
    or exists (
      select 1 from public.campaigns c
      where c.id = campaign_collaborations.campaign_id
        and c.brand_id = auth.uid()
    )
  );

-- ── escrow_transactions: participants read only; no client writes ──
create policy "escrow_select_participant" on public.escrow_transactions
  for select using (brand_id = auth.uid() or creator_id = auth.uid());
