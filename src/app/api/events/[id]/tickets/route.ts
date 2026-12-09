import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOwnedEvent } from "@/lib/auth";

const ticketCategorySchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1, "Ticket name is required").max(80),
  description: z.string().trim().max(300).optional().nullable(),
  quantity: z.number().int().min(1, "Quantity must be at least 1").max(100000),
});

const payloadSchema = z.object({
  maxCapacity: z.number().int().min(1).max(1000000).nullable().optional(),
  registrationStart: z.string().nullable().optional(),
  registrationEnd: z.string().nullable().optional(),
  categories: z
    .array(ticketCategorySchema)
    .min(1, "At least one ticket category is required")
    .max(20),
});

export async function PUT(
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
    const parsed = payloadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Invalid ticket category configuration",
        },
        { status: 400 }
      );
    }

    const { maxCapacity, registrationStart, registrationEnd, categories } =
      parsed.data;

    const startDt = registrationStart ? new Date(registrationStart) : null;
    const endDt = registrationEnd ? new Date(registrationEnd) : null;

    if (startDt && endDt && endDt <= startDt) {
      return NextResponse.json(
        { error: "Registration end date must be after the start date." },
        { status: 400 }
      );
    }

    const existingCategories = await prisma.ticketCategory.findMany({
      where: { eventId: event.id },
      include: { _count: { select: { registrations: true } } },
    });

    const totalExistingRegistrations = existingCategories.reduce(
      (sum, c) => sum + c._count.registrations,
      0
    );

    if (
      maxCapacity !== null &&
      maxCapacity !== undefined &&
      maxCapacity < totalExistingRegistrations
    ) {
      return NextResponse.json(
        {
          error: `Maximum event capacity cannot be less than the ${totalExistingRegistrations} existing registration(s).`,
        },
        { status: 400 }
      );
    }

    const existingMap = new Map(existingCategories.map((c) => [c.id, c]));
    const incomingIds = new Set(
      categories.map((c) => c.id).filter((x): x is string => Boolean(x))
    );

    // Block deleting categories that already have registrations
    for (const existing of existingCategories) {
      if (
        !incomingIds.has(existing.id) &&
        existing._count.registrations > 0
      ) {
        return NextResponse.json(
          {
            error: `Cannot remove "${existing.name}" because ${existing._count.registrations} participant(s) have already registered with it.`,
          },
          { status: 400 }
        );
      }
    }

    // Block reducing quantity below registered count
    for (const cat of categories) {
      if (cat.id && existingMap.has(cat.id)) {
        const regCount = existingMap.get(cat.id)!._count.registrations;
        if (cat.quantity < regCount) {
          return NextResponse.json(
            {
              error: `Cannot set quantity of "${cat.name}" to ${cat.quantity} because ${regCount} ticket(s) are already claimed.`,
            },
            { status: 400 }
          );
        }
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.event.update({
        where: { id: event.id },
        data: {
          maxCapacity: maxCapacity ?? null,
          registrationStart: startDt,
          registrationEnd: endDt,
        },
      });

      const toDelete = existingCategories
        .filter((c) => !incomingIds.has(c.id))
        .map((c) => c.id);

      if (toDelete.length > 0) {
        await tx.ticketCategory.deleteMany({
          where: { id: { in: toDelete }, eventId: event.id },
        });
      }

      for (let i = 0; i < categories.length; i++) {
        const cat = categories[i];
        if (cat.id && existingMap.has(cat.id)) {
          await tx.ticketCategory.update({
            where: { id: cat.id },
            data: {
              name: cat.name,
              description: cat.description || null,
              quantity: cat.quantity,
              order: i,
            },
          });
        } else {
          await tx.ticketCategory.create({
            data: {
              eventId: event.id,
              name: cat.name,
              description: cat.description || null,
              quantity: cat.quantity,
              order: i,
            },
          });
        }
      }

      return tx.ticketCategory.findMany({
        where: { eventId: event.id },
        orderBy: { order: "asc" },
        include: { _count: { select: { registrations: true } } },
      });
    });

    return NextResponse.json({ ticketCategories: updated });
  } catch (error) {
    console.error("Save ticket categories error:", error);
    return NextResponse.json(
      { error: "Failed to save ticket categories." },
      { status: 500 }
    );
  }
}
