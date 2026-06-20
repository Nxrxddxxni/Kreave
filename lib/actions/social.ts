"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProvider } from "@/lib/social";
import { syncAccount, reaggregateCreator } from "@/lib/social/sync";
import { decrypt } from "@/lib/crypto";
import type { Platform } from "@/types";
import type { TokenSet } from "@/lib/social/types";

function revalidateCreator() {
  revalidatePath("/creator/dashboard");
  revalidatePath("/creator/accounts");
}

export async function disconnectAccount(platform: Platform) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from("social_accounts")
    .delete()
    .eq("creator_id", user.id)
    .eq("platform", platform);

  await reaggregateCreator(supabase, user.id);
  revalidateCreator();
}

export async function refreshAccounts() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const admin = createAdminClient();
  const { data: accounts } = await supabase
    .from("social_accounts")
    .select("platform, access_token, refresh_token, token_expires_at")
    .eq("creator_id", user.id);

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

      // Refresh if expired (60s buffer) and we have the means to.
      const expired =
        tokens.expiresAt && tokens.expiresAt.getTime() < Date.now() + 60_000;
      if (expired && tokens.refreshToken && provider.refresh) {
        tokens = await provider.refresh(tokens.refreshToken);
      }

      await syncAccount({
        db: supabase,
        admin,
        creatorId: user.id,
        platform: account.platform as Platform,
        tokens,
      });
    } catch (e) {
      console.error(`refresh failed for ${account.platform}`, e);
    }
  }

  revalidateCreator();
}
