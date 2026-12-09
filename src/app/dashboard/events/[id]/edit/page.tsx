import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireOwnedEvent } from "@/lib/auth";
import { EventForm } from "@/components/EventForm";

export default async function EditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { org, event } = await requireOwnedEvent(id);

  if (!org) redirect("/login");
  if (!event) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href={`/dashboard/events/${event.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Event Management
        </Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          Edit Event Details
        </h1>
      </div>

      <EventForm
        mode="edit"
        initialData={{
          id: event.id,
          title: event.title,
          slug: event.slug,
          description: event.description,
          category: event.category,
          eventDate: new Date(event.eventDate).toISOString().slice(0, 10),
          startTime: event.startTime,
          endTime: event.endTime,
          mode: event.mode,
          venue: event.venue,
          organizerName: event.organizerName,
          contactEmail: event.contactEmail,
          contactPhone: event.contactPhone,
          bannerUrl: event.bannerUrl || "",
          logoUrl: event.logoUrl || "",
        }}
      />
    </div>
  );
}
