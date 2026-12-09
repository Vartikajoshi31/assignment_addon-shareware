import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireOwnedEvent } from "@/lib/auth";
import { EventWorkspaceTabs } from "@/components/EventWorkspaceTabs";
import { FormBuilder } from "@/components/FormBuilder";
import type { FieldType, FormFieldInput } from "@/types/event";

export default async function EventFormBuilderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { org, event } = await requireOwnedEvent(id);

  if (!org) redirect("/login");
  if (!event) notFound();

  const fields = await prisma.formField.findMany({
    where: { eventId: event.id },
    orderBy: { order: "asc" },
  });

  const mapped: FormFieldInput[] = fields.map((f) => ({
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
    <div className="space-y-6">
      <EventWorkspaceTabs
        eventId={event.id}
        eventTitle={event.title}
        eventSlug={event.slug}
        status={event.status}
        activeTab="form"
      />

      <FormBuilder eventId={event.id} initialFields={mapped} />
    </div>
  );
}
