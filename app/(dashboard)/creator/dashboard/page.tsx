import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getSessionProfile } from "@/lib/auth";

const STATS = [
  { label: "Total followers", value: "—" },
  { label: "Avg. engagement", value: "—" },
  { label: "Connected platforms", value: "0" },
];

export default async function CreatorDashboardPage() {
  const session = await getSessionProfile();
  const name = session?.profile?.display_name ?? "there";

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome, {name}
        </h1>
        <p className="text-[var(--color-muted)]">
          Your unified creator analytics live here.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {STATS.map((s) => (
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

      <Card>
        <CardHeader>
          <CardTitle>Connect your socials</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-[var(--color-muted)]">
          Link your YouTube, Instagram, TikTok, X, and Facebook accounts to pull
          your stats automatically. Account connection arrives in the next
          phase.
        </CardContent>
      </Card>
    </div>
  );
}
