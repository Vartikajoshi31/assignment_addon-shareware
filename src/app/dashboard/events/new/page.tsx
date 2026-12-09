import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireOrganization } from "@/lib/auth";
import { EventForm } from "@/components/EventForm";

export default async function NewEventPage() {
  const org = await requireOrganization();
  if (!org) {
    redirect("/login");
  }

  const nextMonth = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          Create a New Event
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Fill in the core event details first. Next, you&apos;ll customize the landing page, registration form, and ticket categories.
        </p>
      </div>

      <EventForm
        mode="create"
        initialData={{
          title: "",
          slug: "",
          description: "",
          category: "Technology & Conference",
          eventDate: nextMonth,
          startTime: "10:00",
          endTime: "17:00",
          mode: "OFFLINE",
          venue: "",
          organizerName: org.name,
          contactEmail: org.email,
          contactPhone: org.phone,
          bannerUrl: "",
          logoUrl: org.logoUrl || "",
        }}
      />
    </div>
  );
}
