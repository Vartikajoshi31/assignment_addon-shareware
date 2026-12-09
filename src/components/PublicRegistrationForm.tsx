"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, AlertCircle, Ticket, Lock } from "lucide-react";
import { validateDynamicFormResponses } from "@/lib/validation";
import type { FormFieldInput } from "@/types/event";

export interface PublicTicketOption {
  id: string;
  name: string;
  description: string | null;
  quantity: number;
  remaining: number;
}

interface PublicRegistrationFormProps {
  slug: string;
  primaryColor: string;
  buttonStyle: "rounded" | "pill" | "square";
  fields: FormFieldInput[];
  ticketOptions: PublicTicketOption[];
  registrationClosedReason: string | null;
  totalRemaining: number;
}

export function PublicRegistrationForm({
  slug,
  primaryColor,
  buttonStyle,
  fields,
  ticketOptions,
  registrationClosedReason,
  totalRemaining,
}: PublicRegistrationFormProps) {
  const router = useRouter();
  const firstAvailable = ticketOptions.find((t) => t.remaining > 0);
  const [selectedTicketId, setSelectedTicketId] = useState<string>(
    firstAvailable?.id || ""
  );
  const [responses, setResponses] = useState<Record<string, unknown>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const btnRadius =
    buttonStyle === "pill"
      ? "rounded-full"
      : buttonStyle === "square"
      ? "rounded-none"
      : "rounded-xl";

  if (registrationClosedReason || totalRemaining <= 0) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Lock className="h-5 w-5 text-amber-600" />
          <h2 className="text-lg font-bold text-slate-900">
            Registrations Closed
          </h2>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          {registrationClosedReason ||
            "All seats for this event have been claimed."}
        </div>
      </div>
    );
  }

  function updateValue(key: string, value: unknown) {
    setResponses((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  }

  function toggleCheckboxOption(key: string, option: string) {
    const current = Array.isArray(responses[key])
      ? (responses[key] as string[])
      : [];
    const exists = current.includes(option);
    const next = exists
      ? current.filter((item) => item !== option)
      : [...current, option];
    updateValue(key, next);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!selectedTicketId) {
      setFormError("Please select an available ticket category.");
      return;
    }

    const clientCheck = validateDynamicFormResponses(fields, responses);
    if (!clientCheck.valid) {
      setFieldErrors(clientCheck.errors);
      setFormError("Please fix the highlighted fields below.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/public/events/${slug}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketCategoryId: selectedTicketId,
          responses,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Could not complete registration.");
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        return;
      }

      router.push(
        `/event/${slug}/confirmation/${data.registration.registrationCode}`
      );
    } catch {
      setFormError("Network error while submitting registration.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Register for Free
          </h2>
          <p className="text-xs text-slate-500">
            {totalRemaining} seat{totalRemaining === 1 ? "" : "s"} remaining
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
          Free Entry
        </span>
      </div>

      {formError && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 sm:text-sm">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* Ticket Category Selection */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
          1. Choose Ticket Category <span className="text-rose-500">*</span>
        </label>
        <div className="space-y-2">
          {ticketOptions.map((cat) => {
            const soldOut = cat.remaining <= 0;
            const selected = selectedTicketId === cat.id;

            return (
              <label
                key={cat.id}
                className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3 transition ${
                  soldOut
                    ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-55"
                    : selected
                    ? "border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <input
                    type="radio"
                    name="ticketCategory"
                    value={cat.id}
                    disabled={soldOut}
                    checked={selected}
                    onChange={() => setSelectedTicketId(cat.id)}
                    className="mt-1 h-4 w-4 text-indigo-600"
                  />
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <Ticket className="h-3.5 w-3.5 text-slate-500" />
                      {cat.name}
                    </p>
                    {cat.description && (
                      <p className="text-xs text-slate-500">{cat.description}</p>
                    )}
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    soldOut
                      ? "bg-rose-100 text-rose-700"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {soldOut ? "Sold Out" : `${cat.remaining} left`}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Dynamic Registration Fields */}
      <div className="space-y-3.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
          2. Participant Details
        </p>

        {fields.map((field) => {
          const val = responses[field.fieldKey];
          const err = fieldErrors[field.fieldKey];

          return (
            <div key={field.fieldKey}>
              <label className="block text-sm font-medium text-slate-700">
                {field.label}
                {field.required && <span className="ml-1 text-rose-500">*</span>}
              </label>

              {field.type === "LONG_TEXT" ? (
                <textarea
                  rows={3}
                  value={typeof val === "string" ? val : ""}
                  onChange={(e) => updateValue(field.fieldKey, e.target.value)}
                  placeholder={field.placeholder || ""}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              ) : field.type === "DROPDOWN" ? (
                <select
                  value={typeof val === "string" ? val : ""}
                  onChange={(e) => updateValue(field.fieldKey, e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">Select {field.label}...</option>
                  {(field.optionsJson || []).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : field.type === "RADIO" ? (
                <div className="mt-1.5 space-y-1.5">
                  {(field.optionsJson || []).map((opt) => (
                    <label
                      key={opt}
                      className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
                    >
                      <input
                        type="radio"
                        name={field.fieldKey}
                        value={opt}
                        checked={val === opt}
                        onChange={() => updateValue(field.fieldKey, opt)}
                        className="h-4 w-4 text-indigo-600"
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              ) : field.type === "CHECKBOX" ? (
                <div className="mt-1.5 space-y-1.5">
                  {(field.optionsJson || []).map((opt) => {
                    const checked =
                      Array.isArray(val) && val.includes(opt);
                    return (
                      <label
                        key={opt}
                        className="flex cursor-pointer items-center gap-2 text-sm text-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            toggleCheckboxOption(field.fieldKey, opt)
                          }
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                        />
                        {opt}
                      </label>
                    );
                  })}
                </div>
              ) : (
                <input
                  type={
                    field.type === "EMAIL"
                      ? "email"
                      : field.type === "PHONE"
                      ? "tel"
                      : field.type === "NUMBER"
                      ? "number"
                      : field.type === "DATE"
                      ? "date"
                      : "text"
                  }
                  value={typeof val === "string" ? val : ""}
                  onChange={(e) => updateValue(field.fieldKey, e.target.value)}
                  placeholder={field.placeholder || ""}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              )}

              {err && <p className="mt-1 text-xs font-medium text-rose-600">{err}</p>}
            </div>
          );
        })}
      </div>

      <button
        type="submit"
        disabled={submitting}
        style={{ backgroundColor: primaryColor }}
        className={`flex w-full items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:opacity-90 disabled:opacity-60 ${btnRadius}`}
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        {submitting ? "Confirming Registration..." : "Complete Free Registration"}
      </button>
    </form>
  );
}
