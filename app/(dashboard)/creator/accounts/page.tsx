import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PLATFORMS } from "@/data/platforms";

export default function CreatorAccountsPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Connected accounts
        </h1>
        <p className="text-[var(--color-muted)]">
          Link social platforms to sync your analytics.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {PLATFORMS.map((p) => (
          <Card key={p.value}>
            <CardHeader className="flex-row items-center justify-between">
              <CardTitle className="text-base">{p.label}</CardTitle>
              <Badge variant="outline">Not connected</Badge>
            </CardHeader>
            <CardContent>
              <Button variant="outline" size="sm" disabled>
                Connect (Phase 1)
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
