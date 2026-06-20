import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Platform } from "@/types";
import type { TokenSet } from "./types";
import { getProvider } from "./index";
import { encrypt, encryptNullable } from "@/lib/crypto";
import { aggregateStats } from "./aggregate";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

interface SyncArgs {
  // Client for social_accounts + creator_profiles writes. In a request this is
  // the user-session client (RLS owner-write); in cron it's the admin client.
  db: SupabaseClient;
  // Service-role client for analytics_snapshots (owner-read-only table).
  admin: SupabaseClient;
  creatorId: string;
  platform: Platform;
  tokens: TokenSet;
}

// Fetches fresh stats, persists the account (encrypted tokens), writes a daily
// snapshot, and recomputes the creator's aggregate profile stats.
export async function syncAccount({
  db,
  admin,
  creatorId,
  platform,
  tokens,
}: SyncArgs): Promise<void> {
  const provider = getProvider(platform);
  if (!provider) throw new Error(`Unsupported platform: ${platform}`);

  const stats = await provider.fetchStats(tokens);

  const { data: account, error: upsertError } = await db
    .from("social_accounts")
    .upsert(
      {
        creator_id: creatorId,
        platform,
        platform_user_id: stats.platformUserId,
        username: stats.username,
        access_token: encrypt(tokens.accessToken),
        refresh_token: encryptNullable(tokens.refreshToken),
        token_expires_at: tokens.expiresAt
          ? tokens.expiresAt.toISOString()
          : null,
        followers: stats.followers,
        engagement_rate: stats.engagementRate,
        last_synced_at: new Date().toISOString(),
      },
      { onConflict: "creator_id,platform" },
    )
    .select("id")
    .single();

  if (upsertError || !account) {
    throw new Error(
      `Failed to save social account: ${upsertError?.message ?? "unknown"}`,
    );
  }

  const { error: snapshotError } = await admin
    .from("analytics_snapshots")
    .upsert(
      {
        social_account_id: account.id,
        snapshot_date: today(),
        followers: stats.followers,
        posts_count: stats.postsCount,
        avg_views: stats.avgViews,
        avg_likes: stats.avgLikes,
        avg_comments: stats.avgComments,
        engagement_rate: stats.engagementRate,
      },
      { onConflict: "social_account_id,snapshot_date" },
    );

  if (snapshotError) {
    throw new Error(`Failed to write snapshot: ${snapshotError.message}`);
  }

  await reaggregateCreator(db, creatorId);
}

// Recomputes creator_profiles aggregate fields from current social accounts.
export async function reaggregateCreator(
  db: SupabaseClient,
  creatorId: string,
): Promise<void> {
  const { data: accounts } = await db
    .from("social_accounts")
    .select("followers, engagement_rate")
    .eq("creator_id", creatorId);

  const { totalFollowers, avgEngagementRate } = aggregateStats(accounts ?? []);

  await db
    .from("creator_profiles")
    .update({
      total_followers: totalFollowers,
      avg_engagement_rate: avgEngagementRate,
    })
    .eq("id", creatorId);
}
