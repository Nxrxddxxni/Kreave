import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getSessionProfile } from "@/lib/auth";
import { MOCK_CAMPAIGNS } from "@/data/mock-campaigns";

function formatNgn(kobo: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(kobo / 100);
}

export default async function BrandDashboardPage() {
  const session = await getSessionProfile();
  const name = session?.profile?.display_name ?? "there";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome, {name}
        </h1>
        <p className="text-[var(--color-muted)]">
          Track your campaigns and discover creators.
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-medium text-[var(--color-muted)]">
          Your campaigns
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {MOCK_CAMPAIGNS.map((c) => (
            <Card key={c.id}>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle className="text-base">{c.title}</CardTitle>
                <Badge variant="outline" className="capitalize">
                  {c.status}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-1 text-sm text-[var(--color-muted)]">
                <p>Budget: {formatNgn(c.budgetNgn)}</p>
                <p>Collaborators: {c.collaborators}</p>
                <p>Deadline: {c.deadline}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        <p className="text-xs text-[var(--color-muted)]">
          Sample data — campaign creation arrives in a later phase.
        </p>
      </div>
    </div>
  );
}
