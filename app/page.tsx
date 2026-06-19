import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { getSessionProfile, dashboardHome } from "@/lib/auth";

export default async function Home() {
  const session = await getSessionProfile();
  if (session) {
    redirect(dashboardHome(session.profile?.role));
  }

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <div className="max-w-2xl space-y-6">
        <span className="inline-block rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-1 text-sm text-[var(--color-muted)]">
          Global creator–brand marketplace
        </span>
        <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
          Where creators and brands{" "}
          <span className="text-[var(--color-primary)]">build together</span>.
        </h1>
        <p className="mx-auto max-w-xl text-lg text-[var(--color-muted)]">
          Discover each other, run campaigns, and transact through secure
          escrow — all in one place.
        </p>
        <div className="flex items-center justify-center gap-4 pt-2">
          <Link href="/signup" className={buttonVariants({ size: "lg" })}>
            Get started
          </Link>
          <Link
            href="/login"
            className={buttonVariants({ size: "lg", variant: "outline" })}
          >
            Log in
          </Link>
        </div>
      </div>
    </main>
  );
}
