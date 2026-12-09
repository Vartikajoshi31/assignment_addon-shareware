import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireOwnedEvent } from "@/lib/auth";

export async function GET(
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

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get("search") || "").trim();
  const ticketCategoryId = (searchParams.get("ticketCategoryId") || "").trim();
  const dateFrom = (searchParams.get("dateFrom") || "").trim();
  const dateTo = (searchParams.get("dateTo") || "").trim();

  const where: Prisma.RegistrationWhereInput = {
    eventId: event.id,
  };

  if (ticketCategoryId) {
    where.ticketCategoryId = ticketCategoryId;
  }

  if (dateFrom || dateTo) {
    const createdAtFilter: Prisma.DateTimeFilter = {};
    if (dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
      createdAtFilter.gte = new Date(`${dateFrom}T00:00:00.000Z`);
    }
    if (dateTo && /^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
      createdAtFilter.lte = new Date(`${dateTo}T23:59:59.999Z`);
    }
    if (createdAtFilter.gte || createdAtFilter.lte) {
      where.createdAt = createdAtFilter;
    }
  }

  if (search) {
    where.OR = [
      { participantName: { contains: search, mode: "insensitive" } },
      { participantEmail: { contains: search, mode: "insensitive" } },
      { participantPhone: { contains: search, mode: "insensitive" } },
      { registrationCode: { contains: search, mode: "insensitive" } },
    ];
  }

  const registrations = await prisma.registration.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      ticketCategory: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({ registrations });
}
