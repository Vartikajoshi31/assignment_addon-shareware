import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Calendar,
  Plus,
  Users,
  CheckCircle2,
  ExternalLink,
  LayoutTemplate,
  FormInput,
  Ticket,
  Settings,
  Clock,
  MapPin,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";

const STATUS_BADGE: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-700 border-slate-200",
  PUBLISHED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  CLOSED: "bg-amber-50 text-amber-700 border-amber-200",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
};

export default async function OrganizationDashboardPage() {
  const org = await requireOrganization();
  if (!org) {
    redirect("/login");
  }

  const events = await prisma.event.findMany({
    where: { organizationId: org.id },
    orderBy: { eventDate: "asc" },
    include: {
      _count: { select: { registrations: true } },
      ticketCategories: { select: { quantity: true } },
    },
  });

  const recentRegistrations = await prisma.registration.findMany({
    where: {
      event: { organizationId: org.id },
    },
    orderBy: { createdAt: "desc" },
    take: 8,
    include: {
      event: { select: { id: true, title: true, slug: true } },
      ticketCategory: { select: { name: true } },
    },
  });

  const todayIsoDate = new Date().toISOString().slice(0, 10);

  const upcomingEvents = events.filter(
    (e) => new Date(e.eventDate).toISOString().slice(0, 10) >= todayIsoDate
  );
  const pastEvents = events
    .filter(
      (e) => new Date(e.eventDate).toISOString().slice(0, 10) < todayIsoDate
    )
    .reverse();

  const totalEvents = events.length;
  const activeEvents = events.filter(
    (e) =>
      e.status === "PUBLISHED" &&
      new Date(e.eventDate).toISOString().slice(0, 10) >= todayIsoDate
  ).length;
  const totalRegistrations = events.reduce(
    (acc, ev) => acc + ev._count.registrations,
    0
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome back, {org.name}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your events, customize public landing pages, and track participant registrations.
          </p>
        </div>

        <Link
          href="/dashboard/events/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Create New Event
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Total Events Created
            </span>
            <span className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <Calendar className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{totalEvents}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Active Published Events
            </span>
            <span className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">{activeEvents}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Total Registrations
            </span>
            <span className="rounded-lg bg-sky-50 p-2 text-sky-600">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {totalRegistrations}
          </p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Upcoming & Past Events */}
        <div className="space-y-6 lg:col-span-2">
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                Upcoming Events ({upcomingEvents.length})
              </h2>
            </div>

            {upcomingEvents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
                <Calendar className="mx-auto h-10 w-10 text-slate-400" />
                <h3 className="mt-3 text-base font-semibold text-slate-900">
                  No upcoming events yet
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Create your first event to design its landing page and start collecting registrations.
                </p>
                <Link
                  href="/dashboard/events/new"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" />
                  Create Event
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingEvents.map((event) => {
                  const totalTicketCap = event.ticketCategories.reduce(
                    (sum, c) => sum + c.quantity,
                    0
                  );
                  const cap = event.maxCapacity
                    ? Math.min(event.maxCapacity, totalTicketCap || event.maxCapacity)
                    : totalTicketCap;

                  return (
                    <div
                      key={event.id}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                STATUS_BADGE[event.status] || STATUS_BADGE.DRAFT
                              }`}
                            >
                              {event.status}
                            </span>
                            <span className="text-xs font-medium text-slate-500">
                              {event.category}
                            </span>
                          </div>
                          <Link
                            href={`/dashboard/events/${event.id}`}
                            className="mt-1.5 block text-lg font-bold text-slate-900 hover:text-indigo-600"
                          >
                            {event.title}
                          </Link>
                          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" />
                              {new Date(event.eventDate).toLocaleDateString()} •{" "}
                              {event.startTime}–{event.endTime}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" />
                              {event.venue}
                            </span>
                          </div>
                        </div>

                        <div className="shrink-0 text-left sm:text-right">
                          <p className="text-xl font-bold text-slate-900">
                            {event._count.registrations}
                            {cap > 0 ? (
                              <span className="text-sm font-normal text-slate-500">
                                {" "}
                                / {cap}
                              </span>
                            ) : null}
                          </p>
                          <p className="text-xs text-slate-500">Registrations</p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                        <Link
                          href={`/dashboard/events/${event.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          <Settings className="h-3.5 w-3.5" />
                          Manage
                        </Link>
                        <Link
                          href={`/dashboard/events/${event.id}/builder`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <LayoutTemplate className="h-3.5 w-3.5" />
                          Landing Builder
                        </Link>
                        <Link
                          href={`/dashboard/events/${event.id}/form`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <FormInput className="h-3.5 w-3.5" />
                          Form
                        </Link>
                        <Link
                          href={`/dashboard/events/${event.id}/tickets`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Ticket className="h-3.5 w-3.5" />
                          Tickets
                        </Link>
                        {event.status === "PUBLISHED" && (
                          <Link
                            href={`/event/${event.slug}`}
                            target="_blank"
                            className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                          >
                            Public Link
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {pastEvents.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold text-slate-900">
                Past Events ({pastEvents.length})
              </h2>
              <div className="space-y-2">
                {pastEvents.map((event) => (
                  <div
                    key={event.id}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center"
                  >
                    <div>
                      <Link
                        href={`/dashboard/events/${event.id}`}
                        className="font-semibold text-slate-800 hover:text-indigo-600"
                      >
                        {event.title}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {new Date(event.eventDate).toLocaleDateString()} •{" "}
                        {event._count.registrations} registrations
                      </p>
                    </div>
                    <Link
                      href={`/dashboard/events/${event.id}`}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-500"
                    >
                      View Participants →
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Recent Registrations */}
        <aside className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Recent Registrations
          </h2>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            {recentRegistrations.length === 0 ? (
              <div className="py-8 text-center">
                <Users className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm text-slate-500">
                  No participants registered yet.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {recentRegistrations.map((reg) => (
                  <li key={reg.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {reg.participantName}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          {reg.participantEmail || reg.registrationCode}
                        </p>
                        <Link
                          href={`/dashboard/events/${reg.event.id}`}
                          className="mt-1 inline-block truncate text-xs font-medium text-indigo-600 hover:underline"
                        >
                          {reg.event.title}
                        </Link>
                      </div>
                      <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {reg.ticketCategory.name}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
