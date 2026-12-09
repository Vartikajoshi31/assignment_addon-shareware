import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOwnedEvent } from "@/lib/auth";
import { eventSchema } from "@/lib/validation";

const statusOnlySchema = z.object({
  status: z.enum(["DRAFT", "PUBLISHED", "CLOSED", "CANCELLED"]),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { org, event } = await requireOwnedEvent(id);

  if (!org) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  const fullEvent = await prisma.event.findUnique({
    where: { id: event.id },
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

  return NextResponse.json({ event: fullEvent });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { org, event } = await requireOwnedEvent(id);

  if (!org) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  try {
    const body = await request.json();

    // Support quick status toggle (publish, unpublish, close, cancel)
    if (Object.keys(body).length === 1 && "status" in body) {
      const parsedStatus = statusOnlySchema.safeParse(body);
      if (!parsedStatus.success) {
        return NextResponse.json(
          { error: "Invalid event status" },
          { status: 400 }
        );
      }

      const updated = await prisma.event.update({
        where: { id: event.id },
        data: { status: parsedStatus.data.status },
      });
      return NextResponse.json({ event: updated });
    }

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

    if (data.slug !== event.slug) {
      const slugTaken = await prisma.event.findFirst({
        where: { slug: data.slug, NOT: { id: event.id } },
        select: { id: true },
      });
      if (slugTaken) {
        return NextResponse.json(
          {
            error: "This URL slug is already in use.",
            fieldErrors: { slug: ["This URL slug is already in use"] },
          },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.event.update({
      where: { id: event.id },
      data: {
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
      },
    });

    return NextResponse.json({ event: updated });
  } catch (error) {
    console.error("Update event error:", error);
    return NextResponse.json(
      { error: "Failed to update event." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { org, event } = await requireOwnedEvent(id);

  if (!org) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!event) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }

  await prisma.event.delete({ where: { id: event.id } });
  return NextResponse.json({ success: true });
}
