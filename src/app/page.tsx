import Link from "next/link";
import {
  Calendar,
  LayoutTemplate,
  FormInput,
  Ticket,
  QrCode,
  BarChart3,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { getSessionOrg } from "@/lib/auth";

export default async function HomePage() {
  const session = await getSessionOrg();

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-100">
      <header className="border-b border-slate-200/80 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Calendar className="h-5 w-5" />
            </span>
            <span>EventFlow</span>
          </Link>

          <div className="flex items-center gap-3">
            {session ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
              >
                Go to Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
                >
                  Register Organization
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            All-in-one Free Event Management Platform
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Build stunning event pages and collect registrations in minutes.
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-slate-600">
            Empower your organization to design custom no-code landing pages,
            configure dynamic registration forms, manage free ticket capacity,
            and issue instant QR passes—all from one dashboard.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href={session ? "/dashboard/events/new" : "/signup"}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-base font-semibold text-white shadow-md hover:bg-indigo-700"
            >
              {session ? "Create New Event" : "Get Started Free"}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/event/techfest-2026"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-base font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              View Live Demo Event
            </Link>
          </div>
        </div>

        <div className="mt-20 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: LayoutTemplate,
              title: "No-Code Landing Page Builder",
              desc: "Customize themes, fonts, templates, and reorder modular sections like Schedule, Speakers, Sponsors, and FAQs with live preview.",
            },
            {
              icon: FormInput,
              title: "Dynamic Form Builder",
              desc: "Add custom text, dropdown, radio, checkbox, date, and number fields with mandatory toggles and automatic client + server validation.",
            },
            {
              icon: Ticket,
              title: "Ticket Categories & Caps",
              desc: "Create General, Student, or VIP free passes with per-category limits, event-wide caps, and automatic close on sold-out dates.",
            },
            {
              icon: QrCode,
              title: "Instant QR Passes & Emails",
              desc: "Participants get a unique registration ID, automated confirmation email, and a downloadable QR code ticket pass.",
            },
            {
              icon: BarChart3,
              title: "Analytics & CSV Export",
              desc: "Track registration trends over time, filter attendees by ticket type or date, search by contact info, and export clean CSVs.",
            },
            {
              icon: Calendar,
              title: "Multi-Tenant Security",
              desc: "Every organization operates in an isolated workspace enforced on the server, with readable public event links.",
            },
          ].map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <feature.icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-slate-900">
                {feature.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {feature.desc}
              </p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
