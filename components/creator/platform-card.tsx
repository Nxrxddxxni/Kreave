import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PLATFORMS } from "@/data/platforms";
import type { Platform } from "@/types";

export interface ConnectedAccount {
  platform: Platform;
  username: string | null;
  followers: number | null;
  engagement_rate: number | null;
  last_synced_at: string | null;
}

function platformLabel(platform: Platform) {
  return PLATFORMS.find((p) => p.value === platform)?.label ?? platform;
}

function formatCount(n: number | null) {
  if (n === null) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return `${n}`;
}

function formatSynced(iso: string | null) {
  if (!iso) return "never";
  return new Date(iso).toLocaleString();
}

export function PlatformCard({ account }: { account: ConnectedAccount }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {platformLabel(account.platform)}
        </CardTitle>
        <p className="text-xs text-[var(--color-muted)]">
          {account.username ?? "—"}
        </p>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-[var(--color-muted)]">Followers</span>
          <span className="font-medium">{formatCount(account.followers)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-[var(--color-muted)]">Engagement</span>
          <span className="font-medium">
            {account.engagement_rate === null
              ? "—"
              : `${account.engagement_rate}%`}
          </span>
        </div>
        <div className="flex justify-between text-xs text-[var(--color-muted)]">
          <span>Last synced</span>
          <span>{formatSynced(account.last_synced_at)}</span>
        </div>
      </CardContent>
    </Card>
  );
}
