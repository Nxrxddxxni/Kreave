# CLAUDE.md — Kreave
> Single source of truth for all Claude Code sessions. Read this fully before writing any code.

---

## Project Overview

**Kreave** is a global creator-brand marketplace platform where creators and brands discover each other, manage campaigns, and transact through a secure escrow payment flow.

- **Domain:** kreavebrand.com
- **Positioning:** Global from day one
- **Stack:** Next.js 15, TypeScript, Tailwind v4, Supabase, Paystack
- **Hosting:** Vercel
- **Package manager:** pnpm

---

## MVP Scope (Ship These 3 Features Only)

1. **Creator Dashboard** — unified analytics pulled from connected social accounts
2. **Brand-Creator Discovery** — manual browse with filters (no AI at MVP)
3. **Escrow + Payment Flow** — Paystack-powered, campaign-scoped escrow

Everything else (AI matching, media kit generator, campaign workspace, post-campaign analytics, blockchain escrow) is **post-MVP**. Do not scaffold, stub, or reference these in MVP code.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript (strict) |
| Styling | Tailwind v4 — no `tailwind.config.ts`; all tokens in `globals.css` as CSS custom properties |
| Components | shadcn/ui |
| Auth | Supabase Auth (email + OAuth) |
| Database | Supabase Postgres + RLS |
| Storage | Supabase Storage (profile images, assets) |
| Edge Functions | Supabase Edge Functions (webhooks, cron) |
| Payments | Paystack only (MVP) — direct REST, no SDK |
| Email | Resend |
| Testing | Vitest |
| Hosting | Vercel |

---

## Tailwind v4 Pattern

No `tailwind.config.ts`. All brand tokens live in `globals.css`:

```css
:root {
  --color-primary: #7C3AED;
  --color-primary-foreground: #ffffff;
  --color-secondary: #F59E0B;
  --color-background: #0F0F0F;
  --color-surface: #1A1A1A;
  --color-border: #2A2A2A;
  --color-text: #F5F5F5;
  --color-muted: #A1A1AA;
}
```

Use utility classes like `bg-[var(--color-primary)]`, `text-[var(--color-text)]`. Never hardcode hex values in components.

---

## User Roles

Two distinct user types — different onboarding, dashboards, and permissions:

### Creator
- Connects social accounts (YouTube, Instagram, TikTok, X, Facebook)
- Has a public profile with stats, niche, rates
- Receives and responds to brand campaign invites
- Gets paid via escrow release

### Brand
- Has a company profile
- Browses and filters creator directory
- Creates campaigns and invites creators
- Funds escrow at campaign start

---

## Database Schema

### Tables

```sql
-- User profiles (extends Supabase auth.users)
profiles (
  id uuid references auth.users primary key,
  role text check (role in ('creator', 'brand')),
  display_name text,
  avatar_url text,
  bio text,
  location text,
  website text,
  created_at timestamptz default now()
)

-- Creator-specific data
creator_profiles (
  id uuid references profiles primary key,
  niche text[],                         -- e.g. ['fashion', 'tech']
  min_rate_usd integer,
  max_rate_usd integer,
  is_available boolean default true,
  total_followers integer,              -- aggregated across platforms
  avg_engagement_rate numeric(5,2)
)

-- Brand-specific data
brand_profiles (
  id uuid references profiles primary key,
  company_name text,
  industry text,
  website text,
  verified boolean default false
)

-- Connected social accounts
social_accounts (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid references profiles,
  platform text check (platform in ('youtube', 'instagram', 'tiktok', 'x', 'facebook')),
  platform_user_id text,
  username text,
  access_token text,                    -- encrypted at rest
  refresh_token text,
  token_expires_at timestamptz,
  followers integer,
  engagement_rate numeric(5,2),
  last_synced_at timestamptz,
  created_at timestamptz default now(),
  unique(creator_id, platform)
)

-- Social analytics snapshots (daily)
analytics_snapshots (
  id uuid primary key default gen_random_uuid(),
  social_account_id uuid references social_accounts,
  snapshot_date date,
  followers integer,
  following integer,
  posts_count integer,
  avg_views integer,
  avg_likes integer,
  avg_comments integer,
  engagement_rate numeric(5,2),
  created_at timestamptz default now(),
  unique(social_account_id, snapshot_date)
)

-- Campaigns
campaigns (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid references profiles,
  title text,
  description text,
  budget_ngn integer,                   -- stored in kobo (smallest unit)
  deliverables text,
  platforms text[],                     -- which platforms the campaign covers
  status text check (status in ('draft', 'active', 'completed', 'cancelled')),
  deadline timestamptz,
  created_at timestamptz default now()
)

-- Campaign applications / invites
campaign_collaborations (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references campaigns,
  creator_id uuid references profiles,
  status text check (status in ('invited', 'applied', 'accepted', 'rejected', 'completed')),
  agreed_rate_ngn integer,              -- in kobo
  creator_notes text,
  brand_notes text,
  created_at timestamptz default now(),
  unique(campaign_id, creator_id)
)

-- Escrow transactions
escrow_transactions (
  id uuid primary key default gen_random_uuid(),
  collaboration_id uuid references campaign_collaborations,
  brand_id uuid references profiles,
  creator_id uuid references profiles,
  amount_ngn integer,                   -- gross amount in kobo
  creator_amount_ngn integer,           -- amount after platform fee (kobo)
  platform_fee_ngn integer,             -- Kreave fee (kobo)
  paystack_reference text unique,
  paystack_transfer_code text,
  status text check (status in ('pending', 'funded', 'released', 'refunded', 'disputed')),
  funded_at timestamptz,
  released_at timestamptz,
  created_at timestamptz default now()
)
```

### RLS Rules (enforce these — no exceptions)
- `profiles`: users can read all, update only their own
- `creator_profiles`: public read, owner write
- `brand_profiles`: public read, owner write
- `social_accounts`: owner read/write only (tokens are sensitive)
- `analytics_snapshots`: owner read only
- `campaigns`: brands own their campaigns; creators can read active campaigns
- `campaign_collaborations`: brand and assigned creator can read; brand creates; creator updates status
- `escrow_transactions`: brand and assigned creator can read their own; no direct writes (use Edge Functions only)

---

## Payout Math

```typescript
const PLATFORM_FEE_RATE = 0.08 // 8% Kreave fee

const amount = agreedRateNgn // gross in kobo
const platformFeeNgn = Math.floor(amount * PLATFORM_FEE_RATE)
const creatorAmountNgn = amount - platformFeeNgn
```

Always store in kobo (smallest Naira unit). Display divides by 100.

---

## Social Platform Integrations

### Approach
- OAuth 2.0 for all platforms
- Store access/refresh tokens encrypted in `social_accounts`
- Pull analytics on connect + daily sync via Supabase Edge Function cron
- Use direct REST calls — no third-party SDK wrappers

### Platform Notes

| Platform | API | Key Limitation |
|---|---|---|
| YouTube | YouTube Data API v3 | Requires Google OAuth; quota: 10,000 units/day |
| Instagram | Instagram Graph API | Requires Facebook Business account; personal accounts not supported |
| TikTok | TikTok for Developers API | Restrictive — only approved apps get full analytics; start with basic profile + follower count |
| X (Twitter) | X API v2 | Free tier very limited; read-only basic metrics |
| Facebook | Facebook Graph API | Page insights only (not personal profiles) |

### MVP Data Points Per Platform (minimum viable)
- Followers / subscriber count
- Engagement rate (last 30 days)
- Total posts / videos
- Username + profile image

Do not attempt to pull post-level analytics, audience demographics, or story metrics at MVP — API access requirements make this post-launch work.

---

## Paystack Integration

- All amounts in **kobo** (1 NGN = 100 kobo)
- Use direct REST fetch — no `@paystack/sdk`
- Base URL: `https://api.paystack.co`
- Secret key stored in `PAYSTACK_SECRET_KEY` env var (never expose to client)

### Escrow Flow
1. Brand initiates payment → Kreave creates Paystack transaction
2. Brand completes payment → Paystack webhook fires `charge.success`
3. Edge Function receives webhook → updates `escrow_transactions.status` to `funded`
4. Brand marks deliverable complete → triggers escrow release
5. Edge Function calls Paystack Transfer API → sends `creator_amount_ngn` to creator's bank
6. Webhook `transfer.success` → updates status to `released`

### Paystack Webhook Verification
```typescript
import crypto from 'crypto'

export function verifyPaystackWebhook(body: string, signature: string): boolean {
  const hash = crypto
    .createHmac('sha512', process.env.PAYSTACK_SECRET_KEY!)
    .update(body)
    .digest('hex')
  return hash === signature
}
```

---

## Folder Structure

```
kreave/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   └── signup/
│   ├── (dashboard)/
│   │   ├── creator/
│   │   │   ├── dashboard/        # analytics overview
│   │   │   ├── accounts/         # connect social accounts
│   │   │   └── campaigns/        # active collaborations
│   │   └── brand/
│   │       ├── dashboard/
│   │       ├── discover/         # creator discovery + filters
│   │       └── campaigns/        # campaign management
│   ├── api/
│   │   └── webhooks/
│   │       └── paystack/
│   └── layout.tsx
├── components/
│   ├── ui/                       # shadcn components
│   ├── creator/
│   ├── brand/
│   └── shared/
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── server.ts
│   │   └── middleware.ts
│   ├── paystack/
│   │   ├── client.ts
│   │   └── webhooks.ts
│   ├── social/
│   │   ├── youtube.ts
│   │   ├── instagram.ts
│   │   ├── tiktok.ts
│   │   ├── twitter.ts
│   │   └── facebook.ts
│   └── utils.ts
├── data/                         # static content (niches, industries, etc.)
├── supabase/
│   ├── migrations/
│   └── functions/
│       ├── sync-analytics/       # daily social stats sync
│       └── process-payouts/      # escrow release handler
├── types/
│   └── index.ts
└── CLAUDE.md
```

---

## Environment Variables

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Paystack
PAYSTACK_SECRET_KEY=
NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY=

# Resend
RESEND_API_KEY=

# Social OAuth
YOUTUBE_CLIENT_ID=
YOUTUBE_CLIENT_SECRET=
INSTAGRAM_APP_ID=
INSTAGRAM_APP_SECRET=
TIKTOK_CLIENT_KEY=
TIKTOK_CLIENT_SECRET=
TWITTER_CLIENT_ID=
TWITTER_CLIENT_SECRET=
FACEBOOK_APP_ID=
FACEBOOK_APP_SECRET=

# App
NEXT_PUBLIC_APP_URL=https://kreavebrand.com
```

---

## Build Rules (Non-Negotiable)

- Every phase ends with `npm run build` exit 0 AND `npx tsc --noEmit` exit 0
- No phase bleed — do not scaffold next phase features during current phase
- Pure functions for all fee calculations and escrow logic — unit test with Vitest
- URL-persisted filter state on discovery page (use `useSearchParams`)
- All static content in `/data/*.ts` — nothing hardcoded in components
- MetaApi/third-party trading SDKs — not applicable here; use platform REST APIs directly
- Never write to `escrow_transactions` directly from client — Edge Functions only
- RLS must be enabled on every table before phase completes

---

## Phases

### Phase 0 — Scaffold + Auth *(start here)*
- Next.js 15 project init with TypeScript, Tailwind v4, shadcn/ui
- Supabase project + all migrations for full schema above
- Supabase Auth: email/password + Google OAuth
- Role selection on signup (creator vs brand)
- Protected route middleware
- Basic layout: sidebar nav, role-aware routing
- Mock data for creator profiles and campaigns (no real API calls yet)
- **DoD:** `npm run build` exit 0, auth flow works end-to-end, role routing works

### Phase 1 — Creator Dashboard + Social Connect
- OAuth connect flow for all 5 platforms
- Token storage in `social_accounts` (encrypted)
- Analytics pull on connect (REST calls per platform)
- Creator dashboard: follower counts, engagement rate, platform cards
- Analytics snapshots written to DB
- **DoD:** build exit 0, at least YouTube + Instagram connect working, stats display correctly

### Phase 2 — Brand-Creator Discovery
- Creator public profiles
- Brand discovery page with filters: niche, platform, follower range, location, rate range
- URL-persisted filter state
- Creator cards grid + detail modal/page
- **DoD:** build exit 0, filters work, state persists in URL

### Phase 3 — Escrow + Payment Flow
- Campaign creation (brand side)
- Collaboration invite/accept flow
- Paystack payment initiation
- Webhook handler for `charge.success` and `transfer.success`
- Escrow release trigger (brand marks complete)
- Supabase Edge Function for payout
- **DoD:** build exit 0, full escrow cycle works end-to-end in test mode, Vitest covers fee calculation logic

---

## Current Phase
**Phase 2** — not started