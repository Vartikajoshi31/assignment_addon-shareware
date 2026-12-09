"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Download,
  Copy,
  Check,
  Globe,
  EyeOff,
  Lock,
  Ban,
  Trash2,
  Users,
  Ticket,
  X,
  Loader2,
  Eye,
} from "lucide-react";
import { RegistrationsChart, type DailyPoint } from "@/components/RegistrationsChart";

export interface ParticipantRow {
  id: string;
  registrationCode: string;
  participantName: string;
  participantEmail: string;
  participantPhone: string | null;
  ticketCategoryId: string;
  ticketCategoryName: string;
  responsesJson: Record<string, unknown>;
  createdAt: string;
}

export interface TicketBreakdown {
  id: string;
  name: string;
  quantity: number;
  registered: number;
}

export interface FormFieldMeta {
  fieldKey: string;
  label: string;
}

interface EventManagementConsoleProps {
  eventId: string;
  slug: string;
  status: string;
  maxCapacity: number | null;
  ticketBreakdown: TicketBreakdown[];
  formFields: FormFieldMeta[];
  initialRegistrations: ParticipantRow[];
}

function toLocalDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function EventManagementConsole({
  eventId,
  slug,
  status: initialStatus,
  maxCapacity,
  ticketBreakdown,
  formFields,
  initialRegistrations,
}: EventManagementConsoleProps) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [statusLoading, setStatusLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedParticipant, setSelectedParticipant] =
    useState<ParticipantRow | null>(null);

  useEffect(() => {
    if (!selectedParticipant) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedParticipant(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedParticipant]);

  const totalRegistrations = initialRegistrations.length;
  const sumTicketCaps = ticketBreakdown.reduce((acc, t) => acc + t.quantity, 0);
  const effectiveCap = maxCapacity
    ? Math.min(maxCapacity, sumTicketCaps || maxCapacity)
    : sumTicketCaps;
  const seatsRemaining = Math.max(0, effectiveCap - totalRegistrations);

  const dailySeries: DailyPoint[] = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of initialRegistrations) {
      const day = toLocalDateKey(r.createdAt);
      counts.set(day, (counts.get(day) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({
        date,
        label: new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        count,
      }));
  }, [initialRegistrations]);

  const filteredRegistrations = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialRegistrations.filter((reg) => {
      if (categoryFilter && reg.ticketCategoryId !== categoryFilter) {
        return false;
      }
      const regDate = toLocalDateKey(reg.createdAt);
      if (dateFrom && regDate < dateFrom) return false;
      if (dateTo && regDate > dateTo) return false;

      if (q) {
        const hay = [
          reg.participantName,
          reg.participantEmail,
          reg.participantPhone || "",
          reg.registrationCode,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialRegistrations, search, categoryFilter, dateFrom, dateTo]);

  const hasActiveFilters = Boolean(
    search.trim() || categoryFilter || dateFrom || dateTo
  );

  function clearFilters() {
    setSearch("");
    setCategoryFilter("");
    setDateFrom("");
    setDateTo("");
  }

  function getExportUrl() {
    const qs = new URLSearchParams();
    if (search.trim()) qs.set("search", search.trim());
    if (categoryFilter) qs.set("ticketCategoryId", categoryFilter);
    if (dateFrom) qs.set("dateFrom", dateFrom);
    if (dateTo) qs.set("dateTo", dateTo);
    const query = qs.toString();
    return `/api/events/${eventId}/registrations/export${
      query ? `?${query}` : ""
    }`;
  }

  async function handleStatusChange(
    nextStatus: "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED"
  ) {
    setActionError(null);
    setStatusMessage(null);
    setStatusLoading(true);
    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Failed to update status.");
        return;
      }
      setStatus(nextStatus);
      setStatusMessage(`Event status updated to ${nextStatus}.`);
      router.refresh();
    } catch {
      setActionError("Network error while updating event status.");
    } finally {
      setStatusLoading(false);
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this event and all its registrations? This cannot be undone."
    );
    if (!confirmed) return;

    setActionError(null);
    setDeleting(true);
    try {
      const res = await fetch(`/api/events/${eventId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        setActionError(data.error || "Failed to delete event.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setActionError("Network error while deleting event.");
    } finally {
      setDeleting(false);
    }
  }

  async function handleCopyPublicLink() {
    const url = `${window.location.origin}/event/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy your public event URL:", url);
    }
  }

  return (
    <div className="space-y-6">
      {/* Publishing & Lifecycle Actions */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Event Visibility & Controls
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <code className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-slate-700">
                /event/{slug}
              </code>
              <button
                type="button"
                onClick={handleCopyPublicLink}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Public Link
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {status !== "PUBLISHED" ? (
              <button
                type="button"
                disabled={statusLoading}
                onClick={() => handleStatusChange("PUBLISHED")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {statusLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Globe className="h-3.5 w-3.5" />
                )}
                Publish Event
              </button>
            ) : (
              <button
                type="button"
                disabled={statusLoading}
                onClick={() => handleStatusChange("DRAFT")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <EyeOff className="h-3.5 w-3.5" />
                Unpublish
              </button>
            )}

            {status !== "CLOSED" && (
              <button
                type="button"
                disabled={statusLoading}
                onClick={() => handleStatusChange("CLOSED")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
              >
                <Lock className="h-3.5 w-3.5" />
                Close Registrations
              </button>
            )}

            {status !== "CANCELLED" && (
              <button
                type="button"
                disabled={statusLoading}
                onClick={() => handleStatusChange("CANCELLED")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
              >
                <Ban className="h-3.5 w-3.5" />
                Cancel Event
              </button>
            )}

            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        </div>

        {statusMessage && (
          <p className="mt-3 text-xs font-medium text-emerald-700">
            {statusMessage}
          </p>
        )}
        {actionError && (
          <p className="mt-3 text-xs font-medium text-rose-600">{actionError}</p>
        )}
      </div>

      {/* Per-event Stats & Chart */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Total Registrations</span>
                <Users className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {totalRegistrations}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Seats Remaining</span>
                <Ticket className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {seatsRemaining}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">
              Registrations by Ticket Category
            </h3>
            <div className="mt-4 space-y-3">
              {ticketBreakdown.map((cat) => {
                const pct =
                  cat.quantity > 0
                    ? Math.min(100, Math.round((cat.registered / cat.quantity) * 100))
                    : 0;
                return (
                  <div key={cat.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-slate-700">
                        {cat.name}
                      </span>
                      <span className="text-slate-500">
                        {cat.registered} / {cat.quantity} (
                        {Math.max(0, cat.quantity - cat.registered)} left)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Registrations Over Time
              </h3>
              <p className="text-xs text-slate-500">
                Daily sign-up volume for this event
              </p>
            </div>
          </div>
          <div className="mt-3">
            <RegistrationsChart data={dailySeries} />
          </div>
        </div>
      </div>

      {/* Participant Management Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Participants ({filteredRegistrations.length})
            </h3>
            <p className="text-xs text-slate-500">
              Search, filter, inspect full form responses, or export to CSV.
            </p>
          </div>

          <a
            href={getExportUrl()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
        </div>

        {/* Search & Filter Controls */}
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, phone, or Reg ID..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Ticket Categories</option>
            {ticketBreakdown.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Filter from date"
              className="w-full rounded-lg border border-slate-300 px-2 py-2 text-xs"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Filter to date"
              className="w-full rounded-lg border border-slate-300 px-2 py-2 text-xs"
            />
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="shrink-0 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        {filteredRegistrations.length === 0 ? (
          <div className="py-12 text-center">
            <Users className="mx-auto h-9 w-9 text-slate-300" />
            <p className="mt-2 text-sm text-slate-500">
              {initialRegistrations.length === 0
                ? "No participants have registered for this event yet."
                : "No participants match your current search or filters."}
            </p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Reg ID</th>
                  <th className="px-4 py-3">Participant</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Ticket</th>
                  <th className="px-4 py-3">Registered</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRegistrations.map((reg) => (
                  <tr key={reg.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                      {reg.registrationCode}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {reg.participantName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {reg.participantEmail || "—"}
                      </p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">
                      {reg.participantPhone || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                        {reg.ticketCategoryName}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                      {new Date(reg.createdAt).toLocaleDateString()}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedParticipant(reg)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Participant Full Details Modal */}
      {selectedParticipant && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="participant-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setSelectedParticipant(null)}
        >
          <div
            className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="font-mono text-xs font-semibold text-indigo-600">
                  {selectedParticipant.registrationCode}
                </p>
                <h4
                  id="participant-modal-title"
                  className="mt-0.5 text-lg font-bold text-slate-900"
                >
                  {selectedParticipant.participantName}
                </h4>
                <p className="text-xs text-slate-500">
                  Ticket: {selectedParticipant.ticketCategoryName} • Registered{" "}
                  {new Date(selectedParticipant.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {Object.entries(selectedParticipant.responsesJson).map(
                ([key, value]) => {
                  const fieldLabel =
                    formFields.find((f) => f.fieldKey === key)?.label || key;
                  const formatted = Array.isArray(value)
                    ? value.join(", ")
                    : String(value ?? "—");

                  return (
                    <div
                      key={key}
                      className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-2.5"
                    >
                      <p className="text-xs font-medium text-slate-500">
                        {fieldLabel}
                      </p>
                      <p className="mt-0.5 text-sm font-medium text-slate-900">
                        {formatted || "—"}
                      </p>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
