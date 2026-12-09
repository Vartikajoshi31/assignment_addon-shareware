"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Download, Printer, Calendar, MapPin, Ticket } from "lucide-react";

interface QrTicketCardProps {
  registrationCode: string;
  participantName: string;
  participantEmail: string;
  ticketCategory: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  organizerName: string;
}

export function QrTicketCard({
  registrationCode,
  participantName,
  participantEmail,
  ticketCategory,
  eventTitle,
  eventDate,
  eventTime,
  venue,
  organizerName,
}: QrTicketCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    const payload = JSON.stringify({
      code: registrationCode,
      event: eventTitle,
      name: participantName,
      ticket: ticketCategory,
    });
    QRCode.toDataURL(payload, {
      width: 240,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then(setQrDataUrl)
      .catch(console.error);
  }, [registrationCode, eventTitle, participantName, ticketCategory]);

  function handleDownloadTicket() {
    if (!qrDataUrl) return;

    const canvas = document.createElement("canvas");
    canvas.width = 760;
    canvas.height = 360;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Header band
    ctx.fillStyle = "#4f46e5";
    ctx.fillRect(0, 0, canvas.width, 76);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 22px system-ui, sans-serif";
    const clippedTitle =
      eventTitle.length > 42 ? `${eventTitle.slice(0, 39)}...` : eventTitle;
    ctx.fillText(clippedTitle, 28, 46, 700);

    // Ticket details
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 22px system-ui, sans-serif";
    ctx.fillText(participantName.slice(0, 36), 28, 128, 450);

    ctx.fillStyle = "#4f46e5";
    ctx.font = "bold 16px system-ui, sans-serif";
    ctx.fillText(`PASS: ${ticketCategory.toUpperCase()}`, 28, 160, 450);

    ctx.fillStyle = "#475569";
    ctx.font = "15px system-ui, sans-serif";
    ctx.fillText(`Registration ID: ${registrationCode}`, 28, 200, 450);
    ctx.fillText(`Date & Time: ${eventDate} • ${eventTime}`, 28, 232, 450);
    const clippedVenue = venue.length > 46 ? `${venue.slice(0, 43)}...` : venue;
    ctx.fillText(`Venue: ${clippedVenue}`, 28, 264, 450);
    ctx.fillText(`Organizer: ${organizerName}`, 28, 296, 450);

    // Border
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);

    const qrImg = new Image();
    qrImg.onload = () => {
      ctx.drawImage(qrImg, 510, 105, 210, 210);
      const link = document.createElement("a");
      link.download = `ticket-${registrationCode}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    };
    qrImg.onerror = () => {
      console.error("Failed to render QR ticket PNG");
    };
    qrImg.src = qrDataUrl;
  }

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">
        <div className="bg-indigo-600 px-6 py-4 text-white">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
              Official Event Pass • Free Entry
            </span>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">
              {ticketCategory}
            </span>
          </div>
          <h2 className="mt-1 text-xl font-bold">{eventTitle}</h2>
        </div>

        <div className="grid gap-6 p-6 sm:grid-cols-12 sm:items-center">
          <div className="space-y-3 sm:col-span-8">
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                Attendee
              </p>
              <p className="text-lg font-bold text-slate-900">
                {participantName}
              </p>
              {participantEmail && (
                <p className="text-xs text-slate-500">{participantEmail}</p>
              )}
            </div>

            <div className="grid gap-2 text-sm text-slate-600">
              <p className="flex items-center gap-2">
                <Ticket className="h-4 w-4 text-indigo-600" />
                <span>
                  Registration ID:{" "}
                  <strong className="font-mono text-slate-900">
                    {registrationCode}
                  </strong>
                </span>
              </p>
              <p className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-indigo-600" />
                <span>
                  {eventDate} • {eventTime}
                </span>
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-indigo-600" />
                <span>{venue}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 sm:col-span-4">
            {qrDataUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={qrDataUrl}
                alt={`QR Ticket ${registrationCode}`}
                className="h-36 w-36 rounded-lg bg-white p-1"
              />
            ) : (
              <div className="h-36 w-36 animate-pulse rounded-lg bg-slate-200" />
            )}
            <span className="mt-2 font-mono text-xs font-semibold text-slate-600">
              {registrationCode}
            </span>
          </div>
        </div>
      </div>

      <div className="no-print flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleDownloadTicket}
          disabled={!qrDataUrl}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
        >
          <Download className="h-4 w-4" />
          Download QR Ticket (PNG)
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Printer className="h-4 w-4" />
          Print Ticket
        </button>
      </div>
    </div>
  );
}
