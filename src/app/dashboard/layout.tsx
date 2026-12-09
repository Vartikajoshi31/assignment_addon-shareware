import { redirect } from "next/navigation";
import { requireOrganization } from "@/lib/auth";
import { DashboardNav } from "@/components/DashboardNav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const org = await requireOrganization();
  if (!org) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <DashboardNav
        orgName={org.name}
        orgEmail={org.email}
        orgLogoUrl={org.logoUrl}
      />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
