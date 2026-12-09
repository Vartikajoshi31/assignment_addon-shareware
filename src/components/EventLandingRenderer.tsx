import {
  Calendar,
  Clock,
  MapPin,
  Mail,
  Phone,
  Sparkles,
  ExternalLink,
  HelpCircle,
  Users,
  Award,
} from "lucide-react";
import type {
  LandingPageData,
  LandingSection,
  ThemeConfig,
} from "@/types/event";

export interface EventRenderInfo {
  title: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  mode: string;
  venue: string;
  organizerName: string;
  bannerUrl?: string | null;
  logoUrl?: string | null;
}

interface EventLandingRendererProps {
  event: EventRenderInfo;
  landing: LandingPageData;
  registrationPanel?: React.ReactNode;
  isPreview?: boolean;
}

function getSafeExternalHref(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function getHeroTextClass(hex: string): string {
  const clean = hex.replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (full.length !== 6) return "text-white";
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.72 ? "text-slate-900" : "text-white";
}

function getFontClass(font: ThemeConfig["fontFamily"]) {
  if (font === "serif") return "font-serif";
  if (font === "mono") return "font-mono";
  return "font-sans";
}

function getRadiusClass(buttonStyle: ThemeConfig["buttonStyle"]) {
  if (buttonStyle === "pill") return "rounded-full";
  if (buttonStyle === "square") return "rounded-none";
  return "rounded-xl";
}

export function EventLandingRenderer({
  event,
  landing,
  registrationPanel,
  isPreview = false,
}: EventLandingRendererProps) {
  const theme = landing.themeJson;
  const fontClass = getFontClass(theme.fontFamily);
  const btnRadius = getRadiusClass(theme.buttonStyle);
  const heroTextClass = getHeroTextClass(theme.primaryColor);
  const isLightHero = heroTextClass === "text-slate-900";
  const enabledSections = landing.sectionsJson.filter((s) => s.enabled);

  const formattedDate = new Date(event.eventDate).toLocaleDateString("en-US", {
    weekday: "short",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div
      className={`min-h-screen ${fontClass}`}
      style={{ backgroundColor: theme.backgroundColor }}
    >
      {/* Hero Section */}
      {landing.template === "classic" ? (
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
            <div className="mx-auto max-w-3xl text-center">
              <div className="flex items-center justify-center gap-3">
                {event.logoUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={event.logoUrl}
                    alt={event.title}
                    className="h-12 w-12 rounded-xl border border-slate-200 object-cover"
                  />
                )}
                <span
                  className="inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold text-white"
                  style={{ backgroundColor: theme.accentColor }}
                >
                  {event.category}
                </span>
              </div>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
                {landing.heroHeading || event.title}
              </h1>

              {landing.heroSubheading && (
                <p className="mt-4 text-lg text-slate-600">
                  {landing.heroSubheading}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-center gap-4 text-sm font-medium text-slate-700">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" style={{ color: theme.primaryColor }} />
                  {formattedDate}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4" style={{ color: theme.primaryColor }} />
                  {event.startTime} – {event.endTime}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4" style={{ color: theme.primaryColor }} />
                  {event.venue}
                </span>
              </div>

              {landing.highlightsJson.length > 0 && (
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {landing.highlightsJson.map((hl, idx) => (
                    <span
                      key={`${hl}-${idx}`}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700"
                    >
                      <Sparkles
                        className="h-3 w-3"
                        style={{ color: theme.primaryColor }}
                      />
                      {hl}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-8">
                <a
                  href="#register-section"
                  className={`inline-flex items-center px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:opacity-90 ${btnRadius}`}
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  Register for Free
                </a>
              </div>
            </div>

            {event.bannerUrl && (
              <div className="mt-10 overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={event.bannerUrl}
                  alt={event.title}
                  className="max-h-96 w-full object-cover"
                />
              </div>
            )}
          </div>
        </header>
      ) : (
        <header
          className={`relative overflow-hidden ${heroTextClass}`}
          style={{
            background: `linear-gradient(135deg, ${theme.primaryColor} 0%, ${theme.accentColor} 100%)`,
          }}
        >
          {event.bannerUrl && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={event.bannerUrl}
                alt={event.title}
                className="absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-overlay"
              />
            </>
          )}
          <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-20">
            <div className="max-w-3xl">
              <div className="flex items-center gap-3">
                {event.logoUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={event.logoUrl}
                    alt={event.title}
                    className="h-12 w-12 rounded-xl border border-white/30 bg-white/10 object-cover"
                  />
                )}
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-sm ${
                    isLightHero ? "bg-slate-900/10" : "bg-white/20"
                  }`}
                >
                  {event.category} • {event.mode}
                </span>
              </div>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl">
                {landing.heroHeading || event.title}
              </h1>

              {landing.heroSubheading && (
                <p
                  className={`mt-4 text-lg ${
                    isLightHero ? "text-slate-700" : "text-white/90"
                  }`}
                >
                  {landing.heroSubheading}
                </p>
              )}

              <div
                className={`mt-6 flex flex-wrap gap-4 text-sm font-medium ${
                  isLightHero ? "text-slate-800" : "text-white/95"
                }`}
              >
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
                    isLightHero ? "bg-white/60" : "bg-black/15"
                  }`}
                >
                  <Calendar className="h-4 w-4" />
                  {formattedDate}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
                    isLightHero ? "bg-white/60" : "bg-black/15"
                  }`}
                >
                  <Clock className="h-4 w-4" />
                  {event.startTime} – {event.endTime}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
                    isLightHero ? "bg-white/60" : "bg-black/15"
                  }`}
                >
                  <MapPin className="h-4 w-4" />
                  {event.venue}
                </span>
              </div>

              {landing.highlightsJson.length > 0 && (
                <div className="mt-6 flex flex-wrap gap-2">
                  {landing.highlightsJson.map((hl, idx) => (
                    <span
                      key={`${hl}-${idx}`}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-sm ${
                        isLightHero ? "bg-white/70" : "bg-white/20"
                      }`}
                    >
                      <Sparkles className="h-3 w-3" />
                      {hl}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-8">
                <a
                  href="#register-section"
                  className={`inline-flex items-center px-6 py-3 text-sm font-bold shadow-lg transition hover:opacity-90 ${btnRadius} ${
                    isLightHero ? "bg-slate-900 text-white" : "bg-white"
                  }`}
                  style={isLightHero ? undefined : { color: theme.primaryColor }}
                >
                  Reserve Your Free Seat
                </a>
              </div>
            </div>
          </div>
        </header>
      )}

      {/* Main Content + Registration Sidebar */}
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-7">
            {enabledSections.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                No landing page sections are currently enabled. Enable sections in the Landing Page Builder.
              </div>
            ) : (
              enabledSections.map((section) => (
                <SectionCard
                  key={section.id}
                  section={section}
                  theme={theme}
                />
              ))
            )}
          </div>

          <aside id="register-section" className="lg:col-span-5">
            <div className="sticky top-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-md">
              {registrationPanel ? (
                registrationPanel
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="text-lg font-bold text-slate-900">
                      Event Registration
                    </h2>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                      style={{ backgroundColor: theme.accentColor }}
                    >
                      Free
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">
                    {isPreview
                      ? "In the live published page, your ticket categories and dynamic registration form appear right here."
                      : "Registration details are loading."}
                  </p>
                  <div
                    className={`w-full py-2.5 text-center text-sm font-semibold text-white opacity-90 ${btnRadius}`}
                    style={{ backgroundColor: theme.primaryColor }}
                  >
                    Complete Registration (Preview)
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        Organized by <strong className="text-slate-700">{event.organizerName}</strong> • Powered by EventFlow
      </footer>
    </div>
  );
}

function SectionCard({
  section,
  theme,
}: {
  section: LandingSection;
  theme: ThemeConfig;
}) {
  const items = Array.isArray(section.data.items) ? section.data.items : [];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
      <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
        <span
          className="h-5 w-1.5 rounded-full"
          style={{ backgroundColor: theme.primaryColor }}
        />
        <h2 className="text-xl font-bold text-slate-900">{section.title}</h2>
      </div>

      <div className="mt-4">
        {section.type === "ABOUT" && (
          <div className="space-y-4">
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700 sm:text-base">
              {section.data.content || "Details coming soon."}
            </p>
            {section.data.imageUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={section.data.imageUrl}
                alt={section.title}
                className="max-h-72 w-full rounded-xl object-cover"
              />
            )}
          </div>
        )}

        {section.type === "SCHEDULE" && (
          <div className="space-y-4">
            {items.length === 0 ? (
              <p className="text-sm text-slate-500">Schedule will be announced soon.</p>
            ) : (
              items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex flex-col gap-1 rounded-xl border border-slate-100 bg-slate-50 p-4 sm:flex-row sm:gap-4"
                >
                  <span
                    className="shrink-0 text-xs font-bold uppercase tracking-wide sm:w-24"
                    style={{ color: theme.primaryColor }}
                  >
                    {item.time || "TBD"}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {item.title}
                    </h3>
                    {item.speaker && (
                      <p className="text-xs font-medium text-slate-500">
                        {item.speaker}
                      </p>
                    )}
                    {item.description && (
                      <p className="mt-1 text-xs text-slate-600">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {section.type === "SPEAKERS" && (
          <div className="grid gap-4 sm:grid-cols-2">
            {items.length === 0 ? (
              <p className="text-sm text-slate-500">Speakers to be announced.</p>
            ) : (
              items.map((sp, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-3.5 rounded-xl border border-slate-100 bg-slate-50 p-4"
                >
                  {sp.avatarUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={sp.avatarUrl}
                      alt={sp.name || "Speaker"}
                      className="h-12 w-12 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                      style={{ backgroundColor: theme.primaryColor }}
                    >
                      <Users className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900">
                      {sp.name}
                    </h3>
                    <p className="text-xs font-medium text-slate-600">
                      {sp.role}
                      {sp.company ? ` • ${sp.company}` : ""}
                    </p>
                    {sp.bio && (
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        {sp.bio}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {section.type === "SPONSORS" && (
          <div className="grid gap-3 sm:grid-cols-2">
            {items.length === 0 ? (
              <p className="text-sm text-slate-500">No sponsors listed yet.</p>
            ) : (
              items.map((sp, idx) => {
                const safeSite = getSafeExternalHref(sp.websiteUrl);
                return (
                  <div
                    key={idx}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5"
                  >
                    {sp.logoUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={sp.logoUrl}
                        alt={sp.name || "Sponsor"}
                        className="h-10 w-10 rounded-lg bg-white p-1 object-contain"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500">
                        <Award className="h-5 w-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      {safeSite ? (
                        <a
                          href={safeSite}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sm font-semibold text-slate-900 hover:underline"
                        >
                          {sp.name}
                          <ExternalLink className="h-3 w-3 text-slate-400" />
                        </a>
                      ) : (
                        <p className="text-sm font-semibold text-slate-900">
                          {sp.name}
                        </p>
                      )}
                      {sp.tier && (
                        <p className="text-xs text-slate-500">{sp.tier}</p>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {section.type === "VENUE" && (
          <div className="space-y-2 text-sm text-slate-700">
            {section.data.heading && (
              <p className="font-semibold text-slate-900">
                {section.data.heading}
              </p>
            )}
            <p className="flex items-start gap-2">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0"
                style={{ color: theme.primaryColor }}
              />
              <span>{section.data.address}</span>
            </p>
            {section.data.instructions && (
              <p className="text-slate-600">{section.data.instructions}</p>
            )}
            {getSafeExternalHref(section.data.mapLink) && (
              <a
                href={getSafeExternalHref(section.data.mapLink)!}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                style={{ color: theme.primaryColor }}
              >
                Open Map / Directions <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}

        {section.type === "FAQS" && (
          <div className="space-y-3">
            {items.length === 0 ? (
              <p className="text-sm text-slate-500">No FAQs added yet.</p>
            ) : (
              items.map((faq, idx) => (
                <details
                  key={idx}
                  className="group rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-slate-900">
                    <span className="flex items-center gap-2">
                      <HelpCircle
                        className="h-4 w-4 shrink-0"
                        style={{ color: theme.primaryColor }}
                      />
                      {faq.question}
                    </span>
                    <span className="text-xs text-slate-400 group-open:rotate-180 transition">
                      ▼
                    </span>
                  </summary>
                  <p className="mt-2 pl-6 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {faq.answer}
                  </p>
                </details>
              ))
            )}
          </div>
        )}

        {section.type === "CONTACT" && (
          <div className="space-y-2.5 text-sm text-slate-700">
            {section.data.email && (
              <p className="flex items-center gap-2">
                <Mail
                  className="h-4 w-4"
                  style={{ color: theme.primaryColor }}
                />
                <a
                  href={`mailto:${section.data.email}`}
                  className="hover:underline"
                >
                  {section.data.email}
                </a>
              </p>
            )}
            {section.data.phone && (
              <p className="flex items-center gap-2">
                <Phone
                  className="h-4 w-4"
                  style={{ color: theme.primaryColor }}
                />
                <span>{section.data.phone}</span>
              </p>
            )}
            {section.data.note && (
              <p className="text-xs text-slate-500">{section.data.note}</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
