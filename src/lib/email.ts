import nodemailer from "nodemailer";

interface ConfirmationEmailInput {
  to: string;
  participantName: string;
  eventTitle: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  ticketCategory: string;
  registrationCode: string;
  confirmationUrl: string;
}

export async function sendRegistrationConfirmationEmail(
  input: ConfirmationEmailInput
): Promise<{ sent: boolean; previewOnly?: boolean }> {
  if (!input.to) {
    return { sent: false };
  }

  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT || "587");
  const from = process.env.SMTP_FROM || "EventFlow <noreply@eventflow.local>";

  if (!host || !user || !pass) {
    console.info("[EventFlow Email Sandbox]", {
      to: input.to,
      subject: `Registration Confirmed: ${input.eventTitle} (${input.registrationCode})`,
      confirmationUrl: input.confirmationUrl,
    });
    return { sent: true, previewOnly: true };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from,
      to: input.to,
      subject: `Registration Confirmed: ${input.eventTitle} (${input.registrationCode})`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="color: #0f172a; margin-top: 0;">You're registered for ${escapeHtml(input.eventTitle)}!</h2>
          <p style="color: #334155;">Hi ${escapeHtml(input.participantName)},</p>
          <p style="color: #334155;">Your free registration is confirmed. Here are your ticket details:</p>
          <div style="background: #f8fafc; padding: 16px; border-radius: 8px; margin: 16px 0;">
            <p style="margin: 4px 0;"><strong>Registration ID:</strong> ${escapeHtml(input.registrationCode)}</p>
            <p style="margin: 4px 0;"><strong>Ticket Category:</strong> ${escapeHtml(input.ticketCategory)}</p>
            <p style="margin: 4px 0;"><strong>Date:</strong> ${escapeHtml(input.eventDate)}</p>
            <p style="margin: 4px 0;"><strong>Time:</strong> ${escapeHtml(input.eventTime)}</p>
            <p style="margin: 4px 0;"><strong>Venue / Access:</strong> ${escapeHtml(input.venue)}</p>
          </div>
          <p style="margin-top: 20px;">
            <a href="${escapeHtml(input.confirmationUrl)}" style="background: #4f46e5; color: #ffffff; padding: 12px 20px; border-radius: 8px; text-decoration: none; display: inline-block;">
              View Confirmation & Download QR Ticket
            </a>
          </p>
        </div>
      `,
    });

    return { sent: true };
  } catch (error) {
    console.error("Failed to send confirmation email:", error);
    return { sent: false };
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
