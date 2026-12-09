import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireOwnedEvent } from "@/lib/auth";

const fieldSchema = z.object({
  label: z.string().trim().min(1, "Field label is required").max(120),
  fieldKey: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9_]+$/, "Field key must be lowercase alphanumeric/underscore"),
  type: z.enum([
    "SHORT_TEXT",
    "LONG_TEXT",
    "EMAIL",
    "PHONE",
    "NUMBER",
    "DROPDOWN",
    "RADIO",
    "CHECKBOX",
    "DATE",
  ]),
  required: z.boolean(),
  placeholder: z.string().trim().max(200).optional().nullable(),
  optionsJson: z.array(z.string().trim().min(1).max(120)).optional().nullable(),
  validationJson: z
    .object({
      minLength: z.number().int().nonnegative().optional(),
      maxLength: z.number().int().positive().optional(),
      min: z.number().optional(),
      max: z.number().optional(),
    })
    .optional()
    .nullable(),
});

const payloadSchema = z.object({
  fields: z.array(fieldSchema).max(50),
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
            "Invalid form field configuration",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const fields = parsed.data.fields;
    const keys = new Set<string>();
    for (const f of fields) {
      if (keys.has(f.fieldKey)) {
        return NextResponse.json(
          { error: `Duplicate field key "${f.fieldKey}". Each field must have a unique key.` },
          { status: 400 }
        );
      }
      keys.add(f.fieldKey);

      if (
        (f.type === "DROPDOWN" || f.type === "RADIO" || f.type === "CHECKBOX") &&
        (!f.optionsJson || f.optionsJson.length === 0)
      ) {
        return NextResponse.json(
          { error: `Field "${f.label}" requires at least one option.` },
          { status: 400 }
        );
      }
    }

    const updatedFields = await prisma.$transaction(async (tx) => {
      await tx.formField.deleteMany({ where: { eventId: event.id } });

      if (fields.length === 0) return [];

      await tx.formField.createMany({
        data: fields.map((f, index) => ({
          eventId: event.id,
          label: f.label,
          fieldKey: f.fieldKey,
          type: f.type,
          required: f.required,
          order: index,
          placeholder: f.placeholder || null,
          optionsJson: f.optionsJson ? (f.optionsJson as object) : undefined,
          validationJson: f.validationJson
            ? (f.validationJson as object)
            : undefined,
        })),
      });

      return tx.formField.findMany({
        where: { eventId: event.id },
        orderBy: { order: "asc" },
      });
    });

    return NextResponse.json({ formFields: updatedFields });
  } catch (error) {
    console.error("Save form fields error:", error);
    return NextResponse.json(
      { error: "Failed to save form fields." },
      { status: 500 }
    );
  }
}
