import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireOrganization } from "@/lib/auth";
import { slugify } from "@/lib/validation";

export async function GET(request: Request) {
  const org = await requireOrganization();
  if (!org) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const rawSlug = searchParams.get("slug") || "";
  const excludeEventId = searchParams.get("excludeEventId") || undefined;
  const normalized = slugify(rawSlug);

  if (normalized.length < 3) {
    return NextResponse.json({ available: false, normalized });
  }

  const existing = await prisma.event.findFirst({
    where: {
      slug: normalized,
      ...(excludeEventId ? { NOT: { id: excludeEventId } } : {}),
    },
    select: { id: true },
  });

  return NextResponse.json({
    available: !existing,
    normalized,
  });
}
