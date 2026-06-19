import { redirect } from "next/navigation";
import { getSessionProfile } from "@/lib/auth";
import { Sidebar } from "@/components/shared/sidebar";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSessionProfile();

  // Middleware guards this too; this is defense-in-depth + data for the shell.
  if (!session || !session.profile) {
    redirect("/login");
  }

  const { profile, email } = session;

  return (
    <div className="flex flex-1">
      <Sidebar
        role={profile.role}
        displayName={profile.display_name ?? "Account"}
        email={email ?? ""}
      />
      <main className="flex-1 overflow-y-auto p-8">{children}</main>
    </div>
  );
}
