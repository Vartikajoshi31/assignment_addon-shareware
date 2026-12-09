import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOwnedEvent } from "@/lib/auth";
import { isSafeUrl } from "@/lib/validation";

const hexColorSchema = z
  .string()
  .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Invalid hex color");

const landingSchema = z.object({
  template: z.enum(["modern", "classic"]),
  themeJson: z.object({
    primaryColor: hexColorSchema,
    accentColor: hexColorSchema,
    backgroundColor: hexColorSchema,
    fontFamily: z.enum(["sans", "serif", "mono"]),
    buttonStyle: z.enum(["rounded", "pill", "square"]),
  }),
  heroHeading: z
    .string()
    .trim()
    .min(2, "Hero heading must be at least 2 characters")
    .max(200),
  heroSubheading: z.string().trim().max(400).optional().default(""),
  highlightsJson: z.array(z.string().trim().min(1).max(80)).max(12),
  sectionsJson: z.array(
    z.object({
      id: z.string().min(1),
      type: z.enum([
        "ABOUT",
        "SCHEDULE",
        "SPEAKERS",
        "SPONSORS",
        "VENUE",
        "FAQS",
        "CONTACT",
      ]),
      title: z
        .string()
        .trim()
        .min(1, "Section title cannot be empty")
        .max(120),
      enabled: z.boolean(),
      data: z.record(z.unknown()),
    })
  ),
});

function hasUnsafeSectionUrls(
  sections: Array<{ data: Record<string, unknown> }>
): boolean {
  const urlKeys = ["imageUrl", "mapLink", "avatarUrl", "logoUrl", "websiteUrl"];
  for (const sec of sections) {
    for (const key of urlKeys) {
      const val = sec.data[key];
      if (typeof val === "string" && val.trim() && !isSafeUrl(val)) {
        return true;
      }
    }
    if (Array.isArray(sec.data.items)) {
      for (const item of sec.data.items) {
        if (item && typeof item === "object") {
          for (const key of urlKeys) {
            const val = (item as Record<string, unknown>)[key];
            if (typeof val === "string" && val.trim() && !isSafeUrl(val)) {
              return true;
            }
          }
        }
      }
    }
  }
  return false;
}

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
    const parsed = landingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Invalid landing page configuration",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    if (hasUnsafeSectionUrls(parsed.data.sectionsJson)) {
      return NextResponse.json(
        {
          error:
            "All image, map, and website URLs must use http://, https://, or /uploads/.",
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const saved = await prisma.landingPageConfig.upsert({
      where: { eventId: event.id },
      update: {
        template: d.template,
        themeJson: d.themeJson as object,
        heroHeading: d.heroHeading,
        heroSubheading: d.heroSubheading,
        highlightsJson: d.highlightsJson,
        sectionsJson: d.sectionsJson as object[],
      },
      create: {
        eventId: event.id,
        template: d.template,
        themeJson: d.themeJson as object,
        heroHeading: d.heroHeading,
        heroSubheading: d.heroSubheading,
        highlightsJson: d.highlightsJson,
        sectionsJson: d.sectionsJson as object[],
      },
    });

    return NextResponse.json({ landingPageConfig: saved });
  } catch (error) {
    console.error("Save landing page error:", error);
    return NextResponse.json(
      { error: "Failed to save landing page configuration." },
      { status: 500 }
    );
  }
}
