import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MOCK_CREATORS } from "@/data/mock-creators";

function formatFollowers(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`;
  return `${n}`;
}

export default function BrandDiscoverPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Discover creators
        </h1>
        <p className="text-[var(--color-muted)]">
          Browse creators. Filters and full profiles arrive in a later phase.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MOCK_CREATORS.map((c) => (
          <Card key={c.id}>
            <CardHeader>
              <CardTitle className="text-base">{c.displayName}</CardTitle>
              <p className="text-xs text-[var(--color-muted)]">{c.location}</p>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-1">
                {c.niches.map((n) => (
                  <Badge key={n} variant="outline">
                    {n}
                  </Badge>
                ))}
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--color-muted)]">Followers</span>
                <span>{formatFollowers(c.totalFollowers)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--color-muted)]">Engagement</span>
                <span>{c.avgEngagementRate}%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--color-muted)]">Rate</span>
                <span>
                  ${c.minRateUsd}–${c.maxRateUsd}
                </span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
