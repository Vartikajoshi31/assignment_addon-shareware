import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { eventSchema } from "@/lib/validation";
import {
  createDefaultLandingPage,
  DEFAULT_FORM_FIELDS,
} from "@/lib/defaults";

export async function GET() {
  const org = await requireOrganization();
  if (!org) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const events = await prisma.event.findMany({
    where: { organizationId: org.id },
    orderBy: { eventDate: "asc" },
    include: {
      _count: {
        select: { registrations: true },
      },
      ticketCategories: {
        select: { id: true, name: true, quantity: true },
      },
    },
  });

  return NextResponse.json({ events });
}

export async function POST(request: Request) {
  const org = await requireOrganization();
  if (!org) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = eventSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Validation failed",
          fieldErrors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = parsed.data;

    const existingSlug = await prisma.event.findUnique({
      where: { slug: data.slug },
      select: { id: true },
    });

    if (existingSlug) {
      return NextResponse.json(
        {
          error: "This public URL slug is already taken. Please choose another.",
          fieldErrors: { slug: ["This URL slug is already in use"] },
        },
        { status: 409 }
      );
    }

    const landing = createDefaultLandingPage({
      title: data.title,
      description: data.description,
      venue: data.venue,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone,
      mode: data.mode,
    });

    const event = await prisma.event.create({
      data: {
        organizationId: org.id,
        slug: data.slug,
        title: data.title,
        description: data.description,
        category: data.category,
        eventDate: new Date(data.eventDate),
        startTime: data.startTime,
        endTime: data.endTime,
        mode: data.mode,
        venue: data.venue,
        organizerName: data.organizerName,
        contactEmail: data.contactEmail,
        contactPhone: data.contactPhone,
        bannerUrl: data.bannerUrl || null,
        logoUrl: data.logoUrl || null,
        maxCapacity: data.maxCapacity ?? null,
        registrationStart: data.registrationStart
          ? new Date(data.registrationStart)
          : null,
        registrationEnd: data.registrationEnd
          ? new Date(data.registrationEnd)
          : null,
        status: "DRAFT",
        landingPageConfig: {
          create: {
            template: landing.template,
            themeJson: landing.themeJson as object,
            heroHeading: landing.heroHeading,
            heroSubheading: landing.heroSubheading,
            highlightsJson: landing.highlightsJson,
            sectionsJson: landing.sectionsJson as object[],
          },
        },
        formFields: {
          create: DEFAULT_FORM_FIELDS.map((field) => ({
            label: field.label,
            fieldKey: field.fieldKey,
            type: field.type,
            required: field.required,
            order: field.order,
            placeholder: field.placeholder || null,
          })),
        },
        ticketCategories: {
          create: [
            {
              name: "General Pass",
              description: "Standard free admission ticket",
              quantity: 100,
              order: 0,
            },
          ],
        },
      },
    });

    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    console.error("Create event error:", error);
    return NextResponse.json(
      { error: "Failed to create event." },
      { status: 500 }
    );
  }
}
