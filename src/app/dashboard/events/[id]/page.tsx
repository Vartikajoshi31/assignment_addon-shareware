import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireOwnedEvent } from "@/lib/auth";
import { EventWorkspaceTabs } from "@/components/EventWorkspaceTabs";
import { EventManagementConsole } from "@/components/EventManagementConsole";

export default async function EventManagementPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { org, event } = await requireOwnedEvent(id);

  if (!org) redirect("/login");
  if (!event) notFound();

  const [ticketCategories, formFields, registrations] = await Promise.all([
    prisma.ticketCategory.findMany({
      where: { eventId: event.id },
      orderBy: { order: "asc" },
      include: { _count: { select: { registrations: true } } },
    }),
    prisma.formField.findMany({
      where: { eventId: event.id },
      orderBy: { order: "asc" },
      select: { fieldKey: true, label: true },
    }),
    prisma.registration.findMany({
      where: { eventId: event.id },
      orderBy: { createdAt: "desc" },
      include: {
        ticketCategory: { select: { id: true, name: true } },
      },
    }),
  ]);

  return (
    <div className="space-y-6">
      <EventWorkspaceTabs
        eventId={event.id}
        eventTitle={event.title}
        eventSlug={event.slug}
        status={event.status}
        activeTab="overview"
      />

      <EventManagementConsole
        eventId={event.id}
        slug={event.slug}
        status={event.status}
        maxCapacity={event.maxCapacity}
        ticketBreakdown={ticketCategories.map((c) => ({
          id: c.id,
          name: c.name,
          quantity: c.quantity,
          registered: c._count.registrations,
        }))}
        formFields={formFields}
        initialRegistrations={registrations.map((r) => ({
          id: r.id,
          registrationCode: r.registrationCode,
          participantName: r.participantName,
          participantEmail: r.participantEmail,
          participantPhone: r.participantPhone,
          ticketCategoryId: r.ticketCategoryId,
          ticketCategoryName: r.ticketCategory.name,
          responsesJson:
            r.responsesJson && typeof r.responsesJson === "object"
              ? (r.responsesJson as Record<string, unknown>)
              : {},
          createdAt: r.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
