import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { QrTicketCard } from "@/components/QrTicketCard";

export const dynamic = "force-dynamic";

export default async function RegistrationConfirmationPage({
  params,
}: {
  params: Promise<{ slug: string; code: string }>;
}) {
  const { slug, code } = await params;

  const registration = await prisma.registration.findFirst({
    where: {
      registrationCode: code,
      event: { slug },
    },
    include: {
      event: true,
      ticketCategory: true,
    },
  });

  if (!registration) {
    notFound();
  }

  const formattedDate = new Date(
    registration.event.eventDate
  ).toLocaleDateString("en-US", {
    weekday: "short",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="no-print rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-900">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
            <div>
              <h1 className="text-xl font-bold">Registration Confirmed!</h1>
              <p className="mt-1 text-sm text-emerald-800">
                Thank you, <strong>{registration.participantName}</strong>! Your
                unique registration ID is{" "}
                <code className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono font-bold">
                  {registration.registrationCode}
                </code>
                .
                {registration.participantEmail
                  ? ` A confirmation email has been triggered for ${registration.participantEmail}.`
                  : ""}
              </p>
            </div>
          </div>
        </div>

        <QrTicketCard
          registrationCode={registration.registrationCode}
          participantName={registration.participantName}
          participantEmail={registration.participantEmail}
          ticketCategory={registration.ticketCategory.name}
          eventTitle={registration.event.title}
          eventDate={formattedDate}
          eventTime={`${registration.event.startTime} – ${registration.event.endTime}`}
          venue={registration.event.venue}
          organizerName={registration.event.organizerName}
        />

        <div className="no-print flex items-center justify-between pt-2">
          <Link
            href={`/event/${slug}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Event Page
          </Link>
        </div>
      </div>
    </div>
  );
}
