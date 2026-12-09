import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireOwnedEvent } from "@/lib/auth";
import { EventWorkspaceTabs } from "@/components/EventWorkspaceTabs";
import { TicketManager } from "@/components/TicketManager";

export default async function EventTicketsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { org, event } = await requireOwnedEvent(id);

  if (!org) redirect("/login");
  if (!event) notFound();

  const categories = await prisma.ticketCategory.findMany({
    where: { eventId: event.id },
    orderBy: { order: "asc" },
    include: {
      _count: { select: { registrations: true } },
    },
  });

  return (
    <div className="space-y-6">
      <EventWorkspaceTabs
        eventId={event.id}
        eventTitle={event.title}
        eventSlug={event.slug}
        status={event.status}
        activeTab="tickets"
      />

      <TicketManager
        eventId={event.id}
        initialMaxCapacity={event.maxCapacity}
        initialRegistrationStart={
          event.registrationStart ? event.registrationStart.toISOString() : ""
        }
        initialRegistrationEnd={
          event.registrationEnd ? event.registrationEnd.toISOString() : ""
        }
        initialCategories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          description: c.description || "",
          quantity: c.quantity,
          registeredCount: c._count.registrations,
        }))}
      />
    </div>
  );
}
