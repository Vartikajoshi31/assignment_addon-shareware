export default function PublicEventLoading() {
  return (
    <div className="min-h-screen bg-slate-50 animate-pulse">
      <div className="h-64 w-full bg-slate-200" />
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="h-44 rounded-2xl bg-slate-200" />
            <div className="h-44 rounded-2xl bg-slate-200" />
          </div>
          <div className="lg:col-span-5">
            <div className="h-96 rounded-2xl bg-slate-200" />
          </div>
        </div>
      </div>
    </div>
  );
}
