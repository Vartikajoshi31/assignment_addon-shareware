import Link from "next/link";
import {
  BarChart3,
  LayoutTemplate,
  FormInput,
  Ticket,
  Eye,
  ExternalLink,
  Pencil,
} from "lucide-react";

interface EventWorkspaceTabsProps {
  eventId: string;
  eventTitle: string;
  eventSlug: string;
  status: string;
  activeTab: "overview" | "builder" | "form" | "tickets" | "preview";
}

export function EventWorkspaceTabs({
  eventId,
  eventTitle,
  eventSlug,
  status,
  activeTab,
}: EventWorkspaceTabsProps) {
  const tabs = [
    {
      key: "overview" as const,
      label: "Overview & Participants",
      href: `/dashboard/events/${eventId}`,
      icon: BarChart3,
    },
    {
      key: "builder" as const,
      label: "Landing Page Builder",
      href: `/dashboard/events/${eventId}/builder`,
      icon: LayoutTemplate,
    },
    {
      key: "form" as const,
      label: "Registration Form",
      href: `/dashboard/events/${eventId}/form`,
      icon: FormInput,
    },
    {
      key: "tickets" as const,
      label: "Tickets & Capacity",
      href: `/dashboard/events/${eventId}/tickets`,
      icon: Ticket,
    },
    {
      key: "preview" as const,
      label: "Preview Page",
      href: `/dashboard/events/${eventId}/preview`,
      icon: Eye,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              {eventTitle}
            </h1>
            <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {status}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Public URL: <code className="text-slate-700">/event/{eventSlug}</code>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/dashboard/events/${eventId}/edit`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Details
          </Link>
          {status === "PUBLISHED" && (
            <Link
              href={`/event/${eventSlug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Open Live Page
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>

      <nav className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <Link
              key={tab.key}
              href={tab.href}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                isActive
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
