import Link from "next/link";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { RefreshButton } from "@/components/creator/refresh-button";
import {
  PlatformCard,
  type ConnectedAccount,
} from "@/components/creator/platform-card";
import { getSessionProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { aggregateStats } from "@/lib/social/aggregate";

function formatCount(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return `${n}`;
}

export default async function CreatorDashboardPage() {
  const session = await getSessionProfile();
  const name = session?.profile?.display_name ?? "there";

  const supabase = await createClient();
  const { data: rows } = session
    ? await supabase
        .from("social_accounts")
        .select(
          "platform, username, followers, engagement_rate, last_synced_at",
        )
        .eq("creator_id", session.userId)
    : { data: [] };

  const accounts = (rows ?? []) as ConnectedAccount[];
  const { totalFollowers, avgEngagementRate, platformCount } =
    aggregateStats(accounts);

  const stats = [
    { label: "Total followers", value: formatCount(totalFollowers) },
    {
      label: "Avg. engagement",
      value: avgEngagementRate === null ? "—" : `${avgEngagementRate}%`,
    },
    { label: "Connected platforms", value: `${platformCount}` },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Welcome, {name}
          </h1>
          <p className="text-[var(--color-muted)]">
            Your unified creator analytics.
          </p>
        </div>
        {accounts.length > 0 && <RefreshButton />}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-[var(--color-muted)]">
                {s.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold">{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {accounts.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Connect your socials</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-[var(--color-muted)]">
            <p>
              Link your social accounts to pull follower counts and engagement
              automatically.
            </p>
            <Link
              href="/creator/accounts"
              className={buttonVariants({ variant: "default", size: "sm" })}
            >
              Connect an account
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-[var(--color-muted)]">
            Platforms
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {accounts.map((a) => (
              <PlatformCard key={a.platform} account={a} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
