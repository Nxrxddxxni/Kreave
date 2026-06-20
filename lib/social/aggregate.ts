// Pure aggregation of a creator's connected-account stats. No I/O — unit-tested.

export interface AccountStat {
  followers: number | null;
  engagement_rate: number | null;
}

export interface AggregatedStats {
  totalFollowers: number;
  avgEngagementRate: number | null;
  platformCount: number;
}

export function aggregateStats(accounts: AccountStat[]): AggregatedStats {
  const totalFollowers = accounts.reduce(
    (sum, a) => sum + (a.followers ?? 0),
    0,
  );

  const engagements = accounts
    .map((a) => a.engagement_rate)
    .filter((r): r is number => r !== null && r !== undefined);

  const avgEngagementRate =
    engagements.length > 0
      ? Number(
          (
            engagements.reduce((sum, r) => sum + r, 0) / engagements.length
          ).toFixed(2),
        )
      : null;

  return {
    totalFollowers,
    avgEngagementRate,
    platformCount: accounts.length,
  };
}
