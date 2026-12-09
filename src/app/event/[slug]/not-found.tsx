import Link from "next/link";
import { CalendarOff } from "lucide-react";

export default function EventNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600">
          <CalendarOff className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">
          Event Not Found or Not Published
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          This event link may be incorrect, unpublished, or removed by the
          organizer.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Go to EventFlow
        </Link>
      </div>
    </div>
  );
}
