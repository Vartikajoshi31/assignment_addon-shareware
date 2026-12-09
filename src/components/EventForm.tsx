"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { ImageUploader } from "@/components/ImageUploader";
import { eventSchema, slugify } from "@/lib/validation";
import type { EventMode } from "@/types/event";

export interface EventFormInitialData {
  id?: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  mode: EventMode;
  venue: string;
  organizerName: string;
  contactEmail: string;
  contactPhone: string;
  bannerUrl: string;
  logoUrl: string;
}

interface EventFormProps {
  mode: "create" | "edit";
  initialData: EventFormInitialData;
}

const CATEGORIES = [
  "Technology & Conference",
  "Workshop & Bootcamp",
  "Hackathon",
  "College Fest",
  "Networking & Meetup",
  "Webinar & Online Talk",
  "Cultural & Arts",
  "Other",
];

const STEP_1_FIELDS = new Set(["title", "slug", "category", "description"]);
const STEP_2_FIELDS = new Set(["eventDate", "startTime", "endTime", "mode", "venue"]);

export function EventForm({ mode, initialData }: EventFormProps) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState<EventFormInitialData>(initialData);
  const [slugEdited, setSlugEdited] = useState(mode === "edit");
  const [slugStatus, setSlugStatus] = useState<
    "idle" | "checking" | "available" | "taken"
  >("idle");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function checkSlugAvailability(value: string): Promise<boolean> {
    const clean = slugify(value);
    if (clean.length < 3) {
      setSlugStatus("idle");
      return false;
    }
    setSlugStatus("checking");
    try {
      const qs = new URLSearchParams({ slug: clean });
      if (form.id) qs.set("excludeEventId", form.id);
      const res = await fetch(`/api/events/check-slug?${qs.toString()}`);
      const data = await res.json();
      setSlugStatus(data.available ? "available" : "taken");
      return Boolean(data.available);
    } catch {
      setSlugStatus("idle");
      return true;
    }
  }

  function handleTitleChange(val: string) {
    const next = { ...form, title: val };
    if (!slugEdited) {
      next.slug = slugify(val);
      setSlugStatus("idle");
    }
    setForm(next);
  }

  function validateStep(currentStep: 1 | 2 | 3): boolean {
    setError(null);
    if (currentStep === 1) {
      if (form.title.trim().length < 3) {
        setError("Event name must be at least 3 characters.");
        return false;
      }
      if (form.slug.trim().length < 3) {
        setError("Public URL slug must be at least 3 characters.");
        return false;
      }
      if (form.description.trim().length < 10) {
        setError("Description must be at least 10 characters.");
        return false;
      }
      if (slugStatus === "taken") {
        setError("That URL slug is already taken. Please pick a unique one.");
        return false;
      }
    }
    if (currentStep === 2) {
      if (!form.eventDate || !form.startTime || !form.endTime) {
        setError("Please select the event date, start time, and end time.");
        return false;
      }
      if (form.endTime <= form.startTime) {
        setError("End time must be after start time.");
        return false;
      }
      if (form.venue.trim().length < 2) {
        setError("Please enter a venue address or online link instructions.");
        return false;
      }
    }
    if (currentStep === 3) {
      const parsed = eventSchema.safeParse(form);
      if (!parsed.success) {
        const flattened = parsed.error.flatten().fieldErrors;
        setFieldErrors(flattened);
        setError(parsed.error.issues[0]?.message || "Please check your inputs.");
        const firstField = parsed.error.issues[0]?.path[0];
        if (typeof firstField === "string") {
          if (STEP_1_FIELDS.has(firstField)) setStep(1);
          else if (STEP_2_FIELDS.has(firstField)) setStep(2);
        }
        return false;
      }
    }
    return true;
  }

  async function handleNextFromStep1() {
    if (!validateStep(1)) return;
    if (slugStatus === "idle") {
      const ok = await checkSlugAvailability(form.slug);
      if (!ok) {
        setError("That URL slug is already taken. Please pick a unique one.");
        return;
      }
    }
    setStep(2);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return;

    setError(null);
    setFieldErrors({});
    setSaving(true);

    try {
      const endpoint =
        mode === "create" ? "/api/events" : `/api/events/${form.id}`;
      const method = mode === "create" ? "POST" : "PATCH";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Please check your inputs.");
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
          const keys = Object.keys(data.fieldErrors);
          if (keys.some((k) => STEP_1_FIELDS.has(k))) setStep(1);
          else if (keys.some((k) => STEP_2_FIELDS.has(k))) setStep(2);
        }
        return;
      }

      if (mode === "create") {
        router.push(`/dashboard/events/${data.event.id}/builder`);
      } else {
        router.push(`/dashboard/events/${data.event.id}`);
      }
      router.refresh();
    } catch {
      setError("Network error while saving event.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Step indicator */}
      <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-white p-2">
        {[
          { num: 1 as const, label: "1. Basic Details" },
          { num: 2 as const, label: "2. Schedule & Venue" },
          { num: 3 as const, label: "3. Organizer & Media" },
        ].map((item) => (
          <button
            key={item.num}
            type="button"
            onClick={() => setStep(item.num)}
            className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
              step === item.num
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
      >
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700">
                Event Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                onBlur={() => checkSlugAvailability(form.slug)}
                placeholder="e.g. TechFest 2027"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {fieldErrors.title && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.title[0]}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Public Event URL <span className="text-rose-500">*</span>
              </label>
              <div className="mt-1.5 flex rounded-lg border border-slate-300 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20">
                <span className="inline-flex items-center rounded-l-lg border-r border-slate-300 bg-slate-50 px-3 text-xs text-slate-500 sm:text-sm">
                  /event/
                </span>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => {
                    setSlugEdited(true);
                    const nextSlug = slugify(e.target.value);
                    setForm({ ...form, slug: nextSlug });
                    setSlugStatus("idle");
                  }}
                  onBlur={() => checkSlugAvailability(form.slug)}
                  placeholder="techfest-2027"
                  className="block w-full rounded-r-lg px-3 py-2 text-sm focus:outline-none"
                />
              </div>
              <div className="mt-1.5 flex items-center gap-2 text-xs">
                {slugStatus === "checking" && (
                  <span className="text-slate-500">Checking availability...</span>
                )}
                {slugStatus === "available" && (
                  <span className="inline-flex items-center gap-1 text-emerald-600">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Slug is available
                  </span>
                )}
                {slugStatus === "taken" && (
                  <span className="text-rose-600">
                    This slug is already taken. Try another.
                  </span>
                )}
                {fieldErrors.slug && (
                  <span className="text-rose-600">{fieldErrors.slug[0]}</span>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Category <span className="text-rose-500">*</span>
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Event Description <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={4}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Describe what attendees will learn, build, or experience..."
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {fieldErrors.description && (
                <p className="mt-1 text-xs text-rose-600">
                  {fieldErrors.description[0]}
                </p>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleNextFromStep1}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Next: Schedule & Venue
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Event Date <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={form.eventDate}
                  onChange={(e) =>
                    setForm({ ...form, eventDate: e.target.value })
                  }
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {fieldErrors.eventDate && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.eventDate[0]}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Start Time <span className="text-rose-500">*</span>
                </label>
                <input
                  type="time"
                  value={form.startTime}
                  onChange={(e) =>
                    setForm({ ...form, startTime: e.target.value })
                  }
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {fieldErrors.startTime && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.startTime[0]}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  End Time <span className="text-rose-500">*</span>
                </label>
                <input
                  type="time"
                  value={form.endTime}
                  onChange={(e) =>
                    setForm({ ...form, endTime: e.target.value })
                  }
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {fieldErrors.endTime && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.endTime[0]}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                Event Mode <span className="text-rose-500">*</span>
              </label>
              <div className="mt-2 grid grid-cols-3 gap-3">
                {(["OFFLINE", "ONLINE", "HYBRID"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setForm({ ...form, mode: m })}
                    className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                      form.mode === m
                        ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                        : "border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {m === "OFFLINE"
                      ? "In-Person"
                      : m === "ONLINE"
                      ? "Online"
                      : "Hybrid"}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">
                {form.mode === "ONLINE"
                  ? "Meeting / Streaming Platform Details"
                  : "Venue / Location"}{" "}
                <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                placeholder={
                  form.mode === "ONLINE"
                    ? "e.g. Zoom Webinar (link shared upon registration)"
                    : "e.g. Main Auditorium, Tech Park, Bengaluru"
                }
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {fieldErrors.venue && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.venue[0]}</p>
              )}
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  if (validateStep(2)) setStep(3);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Next: Organizer & Media
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Organizer Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.organizerName}
                  onChange={(e) =>
                    setForm({ ...form, organizerName: e.target.value })
                  }
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {fieldErrors.organizerName && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.organizerName[0]}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Contact Email <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  value={form.contactEmail}
                  onChange={(e) =>
                    setForm({ ...form, contactEmail: e.target.value })
                  }
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {fieldErrors.contactEmail && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.contactEmail[0]}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Contact Phone <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  value={form.contactPhone}
                  onChange={(e) =>
                    setForm({ ...form, contactPhone: e.target.value })
                  }
                  className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                {fieldErrors.contactPhone && (
                  <p className="mt-1 text-xs text-rose-600">
                    {fieldErrors.contactPhone[0]}
                  </p>
                )}
              </div>
            </div>

            <ImageUploader
              label="Event Banner Image"
              value={form.bannerUrl}
              onChange={(url) => setForm({ ...form, bannerUrl: url })}
              aspect="banner"
              helperText="Recommended wide image (e.g. 1200×600px)."
            />
            {fieldErrors.bannerUrl && (
              <p className="-mt-3 text-xs text-rose-600">
                {fieldErrors.bannerUrl[0]}
              </p>
            )}

            <ImageUploader
              label="Event Logo / Badge"
              value={form.logoUrl}
              onChange={(url) => setForm({ ...form, logoUrl: url })}
              helperText="Square logo shown on the event header and ticket."
            />
            {fieldErrors.logoUrl && (
              <p className="-mt-3 text-xs text-rose-600">
                {fieldErrors.logoUrl[0]}
              </p>
            )}

            <div className="flex justify-between pt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving
                  ? "Saving..."
                  : mode === "create"
                  ? "Create Event & Open Page Builder"
                  : "Save Event Changes"}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
