import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireOwnedEvent } from "@/lib/auth";
import { createDefaultLandingPage } from "@/lib/defaults";
import { EventWorkspaceTabs } from "@/components/EventWorkspaceTabs";
import { LandingPageBuilder } from "@/components/LandingPageBuilder";
import type { LandingPageData, LandingSection, ThemeConfig } from "@/types/event";

export default async function EventBuilderPage({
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

  const initialLanding: LandingPageData = landingRecord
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
    <div className="space-y-6">
      <EventWorkspaceTabs
        eventId={event.id}
        eventTitle={event.title}
        eventSlug={event.slug}
        status={event.status}
        activeTab="builder"
      />

      <LandingPageBuilder
        eventId={event.id}
        eventInfo={{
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
        initialLanding={initialLanding}
      />
    </div>
  );
}
