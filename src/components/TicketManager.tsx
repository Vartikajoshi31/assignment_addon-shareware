"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Ticket,
} from "lucide-react";

export interface TicketCategoryRow {
  id?: string;
  name: string;
  description: string;
  quantity: number;
  registeredCount: number;
}

interface TicketManagerProps {
  eventId: string;
  initialMaxCapacity: number | null;
  initialRegistrationStart: string;
  initialRegistrationEnd: string;
  initialCategories: TicketCategoryRow[];
}

function isoToLocalInput(iso: string): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(
    dt.getDate()
  )}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

function localInputToIso(localVal: string): string | null {
  if (!localVal) return null;
  const dt = new Date(localVal);
  return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
}

export function TicketManager({
  eventId,
  initialMaxCapacity,
  initialRegistrationStart,
  initialRegistrationEnd,
  initialCategories,
}: TicketManagerProps) {
  const [maxCapacity, setMaxCapacity] = useState<string>(
    initialMaxCapacity ? String(initialMaxCapacity) : ""
  );
  const [registrationStart, setRegistrationStart] = useState(() =>
    isoToLocalInput(initialRegistrationStart)
  );
  const [registrationEnd, setRegistrationEnd] = useState(() =>
    isoToLocalInput(initialRegistrationEnd)
  );
  const [categories, setCategories] =
    useState<TicketCategoryRow[]>(initialCategories);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function addCategory() {
    setCategories([
      ...categories,
      {
        name: "VIP Pass",
        description: "",
        quantity: 50,
        registeredCount: 0,
      },
    ]);
  }

  function updateCategory(idx: number, patch: Partial<TicketCategoryRow>) {
    const copy = [...categories];
    copy[idx] = { ...copy[idx], ...patch };
    setCategories(copy);
  }

  function removeCategory(idx: number) {
    setCategories(categories.filter((_, i) => i !== idx));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const res = await fetch(`/api/events/${eventId}/tickets`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maxCapacity: maxCapacity.trim() ? Number(maxCapacity) : null,
          registrationStart: localInputToIso(registrationStart),
          registrationEnd: localInputToIso(registrationEnd),
          categories: categories.map((c) => ({
            id: c.id,
            name: c.name,
            description: c.description || null,
            quantity: Number(c.quantity) || 1,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update ticket categories.");
        return;
      }

      setCategories(
        data.ticketCategories.map(
          (c: {
            id: string;
            name: string;
            description: string | null;
            quantity: number;
            _count: { registrations: number };
          }) => ({
            id: c.id,
            name: c.name,
            description: c.description || "",
            quantity: c.quantity,
            registeredCount: c._count.registrations,
          })
        )
      );
      setMessage("Ticket categories and registration limits saved!");
    } catch {
      setError("Network error while saving ticket settings.");
    } finally {
      setSaving(false);
    }
  }

  const totalAllocated = categories.reduce(
    (sum, c) => sum + (Number(c.quantity) || 0),
    0
  );

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Free Ticket Categories & Registration Window
          </h2>
          <p className="text-xs text-slate-500">
            All registrations are free. Remaining seats automatically update and close when sold out or expired.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 sm:text-sm"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saving ? "Saving..." : "Save Ticket Settings"}
        </button>
      </div>

      {message && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {message}
          </span>
          <Link
            href={`/dashboard/events/${eventId}`}
            className="font-semibold underline"
          >
            Go to Publish & Manage →
          </Link>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Event-level capacity & registration dates */}
      <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Maximum Event Capacity (optional)
          </label>
          <input
            type="number"
            min={1}
            value={maxCapacity}
            onChange={(e) => setMaxCapacity(e.target.value)}
            placeholder={`Unlimited (Sum of tickets: ${totalAllocated})`}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Leave empty to use the sum of category quantities ({totalAllocated}).
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Registration Opens (optional)
          </label>
          <input
            type="datetime-local"
            value={registrationStart}
            onChange={(e) => setRegistrationStart(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Registration Closes (optional)
          </label>
          <input
            type="datetime-local"
            value={registrationEnd}
            onChange={(e) => setRegistrationEnd(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Categories List */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900">
            Ticket Categories ({categories.length})
          </h3>
          <button
            type="button"
            onClick={addCategory}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Category
          </button>
        </div>

        <div className="space-y-3">
          {categories.map((cat, idx) => (
            <div
              key={cat.id || `new-${idx}`}
              className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-12 sm:items-center"
            >
              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-slate-600">
                  Category Name
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <Ticket className="h-4 w-4 shrink-0 text-indigo-600" />
                  <input
                    type="text"
                    required
                    value={cat.name}
                    onChange={(e) =>
                      updateCategory(idx, { name: e.target.value })
                    }
                    placeholder="e.g. General, Student Pass, VIP"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                </div>
              </div>

              <div className="sm:col-span-4">
                <label className="block text-xs font-medium text-slate-600">
                  Description (optional)
                </label>
                <input
                  type="text"
                  value={cat.description}
                  onChange={(e) =>
                    updateCategory(idx, { description: e.target.value })
                  }
                  placeholder="Who is this pass for?"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600">
                  Quantity
                </label>
                <input
                  type="number"
                  min={Math.max(1, cat.registeredCount)}
                  required
                  value={cat.quantity}
                  onChange={(e) =>
                    updateCategory(idx, {
                      quantity: Number(e.target.value) || 1,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div className="flex items-center justify-between gap-2 sm:col-span-2 sm:flex-col sm:items-end">
                <span className="text-xs text-slate-500">
                  {cat.registeredCount} claimed
                </span>
                <button
                  type="button"
                  disabled={categories.length <= 1 || cat.registeredCount > 0}
                  onClick={() => removeCategory(idx)}
                  title={
                    cat.registeredCount > 0
                      ? "Cannot delete category with existing registrations"
                      : "Delete category"
                  }
                  className="inline-flex items-center gap-1 rounded p-1.5 text-xs text-rose-600 hover:bg-rose-50 disabled:opacity-35"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
