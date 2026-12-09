import { NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  extractParticipantSummary,
  validateDynamicFormResponses,
} from "@/lib/validation";
import { sendRegistrationConfirmationEmail } from "@/lib/email";
import type { FieldType, FormFieldInput } from "@/types/event";

const registrationBodySchema = z.object({
  ticketCategoryId: z.string().min(1, "Please select a ticket category"),
  responses: z.record(z.unknown()),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  try {
    const body = await request.json();
    const parsed = registrationBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Invalid registration submission.",
        },
        { status: 400 }
      );
    }

    const event = await prisma.event.findUnique({
      where: { slug },
      include: {
        formFields: { orderBy: { order: "asc" } },
        ticketCategories: { orderBy: { order: "asc" } },
      },
    });

    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    if (event.status !== "PUBLISHED") {
      return NextResponse.json(
        { error: "Registrations are currently closed for this event." },
        { status: 400 }
      );
    }

    const now = new Date();
    if (event.registrationStart && now < event.registrationStart) {
      return NextResponse.json(
        { error: "Registrations have not opened yet." },
        { status: 400 }
      );
    }
    if (event.registrationEnd && now > event.registrationEnd) {
      return NextResponse.json(
        { error: "Registration deadline has passed." },
        { status: 400 }
      );
    }

    const selectedCategory = event.ticketCategories.find(
      (c) => c.id === parsed.data.ticketCategoryId
    );
    if (!selectedCategory) {
      return NextResponse.json(
        { error: "Selected ticket category is invalid." },
        { status: 400 }
      );
    }

    const fieldInputs: FormFieldInput[] = event.formFields.map((f) => ({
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

    const validation = validateDynamicFormResponses(
      fieldInputs,
      parsed.data.responses
    );
    if (!validation.valid) {
      return NextResponse.json(
        {
          error: "Please fix the highlighted form errors.",
          fieldErrors: validation.errors,
        },
        { status: 400 }
      );
    }

    const summary = extractParticipantSummary(
      fieldInputs,
      parsed.data.responses
    );

    const registrationCode = `REG-${new Date().getFullYear()}-${crypto
      .randomBytes(4)
      .toString("hex")
      .toUpperCase()}`;

    const created = await prisma.$transaction(
      async (tx) => {
        const [categoryCount, totalEventCount] = await Promise.all([
          tx.registration.count({
            where: { ticketCategoryId: selectedCategory.id },
          }),
          tx.registration.count({
            where: { eventId: event.id },
          }),
        ]);

        if (categoryCount >= selectedCategory.quantity) {
          throw new Error("CATEGORY_SOLD_OUT");
        }

        if (event.maxCapacity && totalEventCount >= event.maxCapacity) {
          throw new Error("EVENT_SOLD_OUT");
        }

        return tx.registration.create({
          data: {
            registrationCode,
            eventId: event.id,
            ticketCategoryId: selectedCategory.id,
            participantName: summary.name,
            participantEmail: summary.email,
            participantPhone: summary.phone,
            responsesJson: parsed.data.responses as Prisma.InputJsonValue,
          },
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      }
    );

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const confirmationUrl = `${appUrl}/event/${event.slug}/confirmation/${created.registrationCode}`;

    if (summary.email) {
      await sendRegistrationConfirmationEmail({
        to: summary.email,
        participantName: summary.name,
        eventTitle: event.title,
        eventDate: new Date(event.eventDate).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        }),
        eventTime: `${event.startTime} – ${event.endTime}`,
        venue: event.venue,
        ticketCategory: selectedCategory.name,
        registrationCode: created.registrationCode,
        confirmationUrl,
      });
    }

    return NextResponse.json(
      {
        registration: {
          registrationCode: created.registrationCode,
          participantName: created.participantName,
          ticketCategoryName: selectedCategory.name,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "CATEGORY_SOLD_OUT") {
        return NextResponse.json(
          { error: "This ticket category is sold out. Please pick another." },
          { status: 409 }
        );
      }
      if (error.message === "EVENT_SOLD_OUT") {
        return NextResponse.json(
          { error: "Maximum event capacity has been reached." },
          { status: 409 }
        );
      }
    }

    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Failed to complete registration. Please try again." },
      { status: 500 }
    );
  }
}
