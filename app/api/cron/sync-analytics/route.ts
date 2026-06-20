import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProvider } from "@/lib/social";
import { syncAccount } from "@/lib/social/sync";
import { decrypt } from "@/lib/crypto";
import type { Platform } from "@/types";
import type { TokenSet } from "@/lib/social/types";

// Daily analytics sync. Guarded by CRON_SECRET. Schedule a caller (Vercel Cron
// or pg_cron) to hit this with `Authorization: Bearer <CRON_SECRET>`.
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: accounts, error } = await admin
    .from("social_accounts")
    .select(
      "creator_id, platform, access_token, refresh_token, token_expires_at",
    );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let synced = 0;
  let failed = 0;

  for (const account of accounts ?? []) {
    const provider = getProvider(account.platform as Platform);
    if (!provider) continue;

    try {
      let tokens: TokenSet = {
        accessToken: decrypt(account.access_token),
        refreshToken: account.refresh_token
          ? decrypt(account.refresh_token)
          : null,
        expiresAt: account.token_expires_at
          ? new Date(account.token_expires_at)
          : null,
      };

      const expired =
        tokens.expiresAt && tokens.expiresAt.getTime() < Date.now() + 60_000;
      if (expired && tokens.refreshToken && provider.refresh) {
        tokens = await provider.refresh(tokens.refreshToken);
      }

      await syncAccount({
        db: admin,
        admin,
        creatorId: account.creator_id,
        platform: account.platform as Platform,
        tokens,
      });
      synced++;
    } catch (e) {
      console.error(`cron sync failed for ${account.platform}`, e);
      failed++;
    }
  }

  return NextResponse.json({ synced, failed });
}
