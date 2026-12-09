import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createDefaultLandingPage } from "@/lib/defaults";
import { EventLandingRenderer } from "@/components/EventLandingRenderer";
import { PublicRegistrationForm } from "@/components/PublicRegistrationForm";
import type {
  FieldType,
  FormFieldInput,
  LandingPageData,
  LandingSection,
  ThemeConfig,
} from "@/types/event";

export const dynamic = "force-dynamic";

export default async function PublicEventPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const event = await prisma.event.findUnique({
    where: { slug },
    include: {
      landingPageConfig: true,
      formFields: { orderBy: { order: "asc" } },
      ticketCategories: {
        orderBy: { order: "asc" },
        include: {
          _count: { select: { registrations: true } },
        },
      },
      _count: { select: { registrations: true } },
    },
  });

  if (!event || event.status === "DRAFT") {
    notFound();
  }

  if (event.status === "CANCELLED") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <span className="inline-block rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
            Event Cancelled
          </span>
          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            {event.title}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            This event has been cancelled by the organizer ({event.organizerName}).
          </p>
          <Link
            href="/"
            className="mt-6 inline-block text-sm font-semibold text-indigo-600 hover:underline"
          >
            ← Back to EventFlow
          </Link>
        </div>
      </div>
    );
  }

  const fallback = createDefaultLandingPage({
    title: event.title,
    description: event.description,
    venue: event.venue,
    contactEmail: event.contactEmail,
    contactPhone: event.contactPhone,
    mode: event.mode,
  });

  const landing: LandingPageData = event.landingPageConfig
    ? {
        template:
          event.landingPageConfig.template === "classic"
            ? "classic"
            : "modern",
        themeJson: event.landingPageConfig.themeJson as unknown as ThemeConfig,
        heroHeading: event.landingPageConfig.heroHeading,
        heroSubheading: event.landingPageConfig.heroSubheading || "",
        highlightsJson: event.landingPageConfig
          .highlightsJson as unknown as string[],
        sectionsJson: event.landingPageConfig
          .sectionsJson as unknown as LandingSection[],
      }
    : fallback;

  const now = new Date();
  let closedReason: string | null = null;
  if (event.status === "CLOSED") {
    closedReason = "The organizer has closed registrations for this event.";
  } else if (event.registrationStart && now < event.registrationStart) {
    closedReason = `Registrations open on ${event.registrationStart.toLocaleString()}.`;
  } else if (event.registrationEnd && now > event.registrationEnd) {
    closedReason = "The registration deadline for this event has passed.";
  }

  const ticketOptions = event.ticketCategories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    description: cat.description,
    quantity: cat.quantity,
    remaining: Math.max(0, cat.quantity - cat._count.registrations),
  }));

  const categoryRemainingSum = ticketOptions.reduce(
    (sum, t) => sum + t.remaining,
    0
  );
  const totalRemaining = event.maxCapacity
    ? Math.max(
        0,
        Math.min(
          categoryRemainingSum,
          event.maxCapacity - event._count.registrations
        )
      )
    : categoryRemainingSum;

  const formFields: FormFieldInput[] = event.formFields.map((f) => ({
    id: f.id,
    label: f.label,
    fieldKey: f.fieldKey,
    type: f.type as FieldType,
    required: f.required,
    order: f.order,
    placeholder: f.placeholder,
    optionsJson: Array.isArray(f.optionsJson)
      ? (f.optionsJson as string[])
      : null,
    validationJson:
      f.validationJson && typeof f.validationJson === "object"
        ? (f.validationJson as FormFieldInput["validationJson"])
        : null,
  }));

  return (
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
      registrationPanel={
        <PublicRegistrationForm
          slug={event.slug}
          primaryColor={landing.themeJson.primaryColor}
          buttonStyle={landing.themeJson.buttonStyle}
          fields={formFields}
          ticketOptions={ticketOptions}
          registrationClosedReason={closedReason}
          totalRemaining={totalRemaining}
        />
      }
    />
  );
}
