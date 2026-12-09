import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, LayoutTemplate } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireOwnedEvent } from "@/lib/auth";
import { createDefaultLandingPage } from "@/lib/defaults";
import { EventLandingRenderer } from "@/components/EventLandingRenderer";
import type { LandingPageData, LandingSection, ThemeConfig } from "@/types/event";

export default async function EventPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { org, event } = await requireOwnedEvent(id);

  if (!org) redirect("/login");
  if (!event) notFound();

  const landingRecord = await prisma.landingPageConfig.findUnique({
    where: { eventId: event.id },
  });

  const fallback = createDefaultLandingPage({
    title: event.title,
    description: event.description,
    venue: event.venue,
    contactEmail: event.contactEmail,
    contactPhone: event.contactPhone,
    mode: event.mode,
  });

  const landing: LandingPageData = landingRecord
    ? {
        template:
          landingRecord.template === "classic" ? "classic" : "modern",
        themeJson: landingRecord.themeJson as unknown as ThemeConfig,
        heroHeading: landingRecord.heroHeading,
        heroSubheading: landingRecord.heroSubheading || "",
        highlightsJson: landingRecord.highlightsJson as unknown as string[],
        sectionsJson: landingRecord.sectionsJson as unknown as LandingSection[],
      }
    : fallback;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <div className="flex items-center gap-2">
          <span className="font-semibold">Preview Mode:</span>
          <span>
            This is how your event page looks before publishing ({event.status}).
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href={`/dashboard/events/${event.id}/builder`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <LayoutTemplate className="h-3.5 w-3.5" />
            Back to Builder
          </Link>
          <Link
            href={`/dashboard/events/${event.id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Manage & Publish
          </Link>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-300 shadow-md">
        <EventLandingRenderer
          event={{
            title: event.title,
            category: event.category,
            eventDate: event.eventDate.toISOString(),
            startTime: event.startTime,
            endTime: event.endTime,
            mode: event.mode,
            venue: event.venue,
            organizerName: event.organizerName,
            bannerUrl: event.bannerUrl,
            logoUrl: event.logoUrl,
          }}
          landing={landing}
          isPreview
        />
      </div>
    </div>
  );
}
