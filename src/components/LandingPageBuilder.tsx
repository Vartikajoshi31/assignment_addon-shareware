"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUp,
  ArrowDown,
  Plus,
  Trash2,
  Eye,
  Save,
  Loader2,
  CheckCircle2,
  Palette,
  Sparkles,
  Layers,
  EyeOff,
} from "lucide-react";
import {
  EventLandingRenderer,
  type EventRenderInfo,
} from "@/components/EventLandingRenderer";
import { ImageUploader } from "@/components/ImageUploader";
import type {
  LandingPageData,
  LandingSection,
  SectionType,
} from "@/types/event";

interface LandingPageBuilderProps {
  eventId: string;
  eventInfo: EventRenderInfo;
  initialLanding: LandingPageData;
}

const SECTION_TEMPLATES: Record<
  SectionType,
  { label: string; createData: () => LandingSection["data"] }
> = {
  ABOUT: {
    label: "About the Event",
    createData: () => ({ content: "Tell attendees why they should attend." }),
  },
  SCHEDULE: {
    label: "Event Schedule",
    createData: () => ({
      items: [{ time: "10:00 AM", title: "Opening Session", speaker: "", description: "" }],
    }),
  },
  SPEAKERS: {
    label: "Speakers & Guests",
    createData: () => ({
      items: [{ name: "Guest Speaker", role: "Keynote", company: "", bio: "", avatarUrl: "" }],
    }),
  },
  SPONSORS: {
    label: "Sponsors & Partners",
    createData: () => ({
      items: [{ name: "Sponsor Name", tier: "Partner", logoUrl: "" }],
    }),
  },
  VENUE: {
    label: "Venue Details",
    createData: () => ({
      heading: "Event Location",
      address: "Main Convention Hall",
      instructions: "",
      mapLink: "",
    }),
  },
  FAQS: {
    label: "FAQs",
    createData: () => ({
      items: [{ question: "Is entry free?", answer: "Yes, all tickets are free." }],
    }),
  },
  CONTACT: {
    label: "Contact Information",
    createData: () => ({ email: "", phone: "", note: "" }),
  },
};

const COLOR_PRESETS = [
  { name: "Indigo", primary: "#4f46e5", accent: "#0ea5e9", bg: "#f8fafc" },
  { name: "Emerald", primary: "#059669", accent: "#14b8a6", bg: "#f0fdf4" },
  { name: "Rose", primary: "#e11d48", accent: "#f97316", bg: "#fff1f2" },
  { name: "Slate", primary: "#0f172a", accent: "#6366f1", bg: "#f8fafc" },
];

export function LandingPageBuilder({
  eventId,
  eventInfo,
  initialLanding,
}: LandingPageBuilderProps) {
  const [config, setConfig] = useState<LandingPageData>(initialLanding);
  const [activeEditorTab, setActiveEditorTab] = useState<
    "theme" | "hero" | "sections"
  >("sections");
  const [showLivePreview, setShowLivePreview] = useState(true);
  const [newHighlight, setNewHighlight] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    setSaveMessage(null);
    setError(null);

    if (config.heroHeading.trim().length < 2) {
      setError("Hero heading must be at least 2 characters.");
      setActiveEditorTab("hero");
      return;
    }

    const emptySection = config.sectionsJson.find((s) => !s.title.trim());
    if (emptySection) {
      setError("Every section must have a title.");
      setActiveEditorTab("sections");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/events/${eventId}/landing`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save landing page.");
        return;
      }
      setSaveMessage("Landing page saved!");
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  function moveSection(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= config.sectionsJson.length) return;
    const copy = [...config.sectionsJson];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setConfig({ ...config, sectionsJson: copy });
  }

  function toggleSection(index: number) {
    const copy = [...config.sectionsJson];
    copy[index] = { ...copy[index], enabled: !copy[index].enabled };
    setConfig({ ...config, sectionsJson: copy });
  }

  function removeSection(index: number) {
    const copy = config.sectionsJson.filter((_, idx) => idx !== index);
    setConfig({ ...config, sectionsJson: copy });
  }

  function addSection(type: SectionType) {
    const template = SECTION_TEMPLATES[type];
    const next: LandingSection = {
      id: `sec-${type.toLowerCase()}-${Date.now()}`,
      type,
      title: template.label,
      enabled: true,
      data: template.createData(),
    };
    setConfig({ ...config, sectionsJson: [...config.sectionsJson, next] });
  }

  function updateSection(index: number, updater: (s: LandingSection) => LandingSection) {
    const copy = [...config.sectionsJson];
    copy[index] = updater(copy[index]);
    setConfig({ ...config, sectionsJson: copy });
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveEditorTab("sections")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold sm:text-sm ${
              activeEditorTab === "sections"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Layers className="h-4 w-4" />
            Sections
          </button>
          <button
            type="button"
            onClick={() => setActiveEditorTab("hero")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold sm:text-sm ${
              activeEditorTab === "hero"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Hero & Highlights
          </button>
          <button
            type="button"
            onClick={() => setActiveEditorTab("theme")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold sm:text-sm ${
              activeEditorTab === "theme"
                ? "bg-slate-900 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Palette className="h-4 w-4" />
            Template & Theme
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLivePreview((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Eye className="h-4 w-4" />
            {showLivePreview ? "Hide Preview" : "Show Live Preview"}
          </button>

          <Link
            href={`/dashboard/events/${eventId}/preview`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Full Preview
          </Link>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60 sm:text-sm"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {saveMessage && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {saveMessage}
          </span>
          <Link
            href={`/dashboard/events/${eventId}/form`}
            className="font-semibold underline"
          >
            Next: Build Registration Form →
          </Link>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div
        className={`grid gap-6 ${
          showLivePreview ? "lg:grid-cols-12" : "grid-cols-1"
        }`}
      >
        {/* Editor Panel */}
        <div
          className={`space-y-4 ${
            showLivePreview ? "lg:col-span-5" : "mx-auto w-full max-w-3xl"
          }`}
        >
          {activeEditorTab === "theme" && (
            <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  Layout Template
                </label>
                <div className="mt-2 grid grid-cols-2 gap-3">
                  {(
                    [
                      {
                        id: "modern",
                        name: "Modern Hero",
                        desc: "Full-bleed gradient header with overlay banner",
                      },
                      {
                        id: "classic",
                        name: "Classic Conference",
                        desc: "Clean white centered header with crisp banner card",
                      },
                    ] as const
                  ).map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setConfig({ ...config, template: tpl.id })}
                      className={`rounded-xl border p-3 text-left transition ${
                        config.template === tpl.id
                          ? "border-indigo-600 bg-indigo-50 ring-1 ring-indigo-600"
                          : "border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <p className="text-sm font-semibold text-slate-900">
                        {tpl.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">{tpl.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-800">
                  Quick Color Presets
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() =>
                        setConfig({
                          ...config,
                          themeJson: {
                            ...config.themeJson,
                            primaryColor: preset.primary,
                            accentColor: preset.accent,
                            backgroundColor: preset.bg,
                          },
                        })
                      }
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full"
                        style={{ backgroundColor: preset.primary }}
                      />
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Primary Color
                  </label>
                  <input
                    type="color"
                    value={config.themeJson.primaryColor}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        themeJson: {
                          ...config.themeJson,
                          primaryColor: e.target.value,
                        },
                      })
                    }
                    className="mt-1 h-9 w-full cursor-pointer rounded border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Accent Color
                  </label>
                  <input
                    type="color"
                    value={config.themeJson.accentColor}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        themeJson: {
                          ...config.themeJson,
                          accentColor: e.target.value,
                        },
                      })
                    }
                    className="mt-1 h-9 w-full cursor-pointer rounded border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Page Background
                  </label>
                  <input
                    type="color"
                    value={config.themeJson.backgroundColor}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        themeJson: {
                          ...config.themeJson,
                          backgroundColor: e.target.value,
                        },
                      })
                    }
                    className="mt-1 h-9 w-full cursor-pointer rounded border border-slate-300"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Typography
                  </label>
                  <select
                    value={config.themeJson.fontFamily}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        themeJson: {
                          ...config.themeJson,
                          fontFamily: e.target.value as "sans" | "serif" | "mono",
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="sans">Modern Sans</option>
                    <option value="serif">Editorial Serif</option>
                    <option value="mono">Developer Mono</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600">
                    Button Shape
                  </label>
                  <select
                    value={config.themeJson.buttonStyle}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        themeJson: {
                          ...config.themeJson,
                          buttonStyle: e.target.value as
                            | "rounded"
                            | "pill"
                            | "square",
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="rounded">Rounded</option>
                    <option value="pill">Pill</option>
                    <option value="square">Square</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeEditorTab === "hero" && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Hero Heading
                </label>
                <input
                  type="text"
                  value={config.heroHeading}
                  onChange={(e) =>
                    setConfig({ ...config, heroHeading: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Hero Subheading / Tagline
                </label>
                <textarea
                  rows={3}
                  value={config.heroSubheading}
                  onChange={(e) =>
                    setConfig({ ...config, heroSubheading: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Event Highlights (Badges)
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {config.highlightsJson.map((hl, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700"
                    >
                      {hl}
                      <button
                        type="button"
                        onClick={() =>
                          setConfig({
                            ...config,
                            highlightsJson: config.highlightsJson.filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                        className="text-indigo-500 hover:text-indigo-900"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={newHighlight}
                    onChange={(e) => setNewHighlight(e.target.value)}
                    placeholder="e.g. Free Lunch, Certificate"
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newHighlight.trim()) return;
                      setConfig({
                        ...config,
                        highlightsJson: [
                          ...config.highlightsJson,
                          newHighlight.trim(),
                        ],
                      });
                      setNewHighlight("");
                    }}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeEditorTab === "sections" && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Add Section
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(Object.keys(SECTION_TEMPLATES) as SectionType[]).map(
                    (type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => addSection(type)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Plus className="h-3 w-3" />
                        {SECTION_TEMPLATES[type].label}
                      </button>
                    )
                  )}
                </div>
              </div>

              {config.sectionsJson.map((section, idx) => (
                <div
                  key={section.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                        {section.type}
                      </span>
                      <input
                        type="text"
                        value={section.title}
                        onChange={(e) =>
                          updateSection(idx, (s) => ({
                            ...s,
                            title: e.target.value,
                          }))
                        }
                        className="w-full rounded border border-transparent px-1.5 py-0.5 text-sm font-semibold text-slate-900 hover:border-slate-200 focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveSection(idx, -1)}
                        disabled={idx === 0}
                        title="Move up"
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(idx, 1)}
                        disabled={idx === config.sectionsJson.length - 1}
                        title="Move down"
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSection(idx)}
                        title={section.enabled ? "Hide section" : "Show section"}
                        className={`rounded p-1 ${
                          section.enabled
                            ? "text-emerald-600 hover:bg-emerald-50"
                            : "text-slate-400 hover:bg-slate-100"
                        }`}
                      >
                        {section.enabled ? (
                          <Eye className="h-4 w-4" />
                        ) : (
                          <EyeOff className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSection(idx)}
                        title="Remove section"
                        className="rounded p-1 text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {section.enabled && (
                    <div className="mt-3">
                      <SectionDataEditor
                        section={section}
                        onChange={(updated) => updateSection(idx, () => updated)}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Preview Pane */}
        {showLivePreview && (
          <div className="lg:col-span-7">
            <div className="sticky top-20 overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-100 px-4 py-2 text-xs text-slate-600">
                <span className="font-semibold">Live Landing Page Preview</span>
                <span>Template: {config.template}</span>
              </div>
              <div className="max-h-[78vh] overflow-y-auto">
                <EventLandingRenderer
                  event={eventInfo}
                  landing={config}
                  isPreview
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SectionDataEditor({
  section,
  onChange,
}: {
  section: LandingSection;
  onChange: (updated: LandingSection) => void;
}) {
  const items = Array.isArray(section.data.items) ? section.data.items : [];

  const updateItem = (
    itemIdx: number,
    key: string,
    value: string
  ) => {
    const nextItems = [...items];
    nextItems[itemIdx] = { ...nextItems[itemIdx], [key]: value };
    onChange({ ...section, data: { ...section.data, items: nextItems } });
  };

  const addItem = (blank: Record<string, string>) => {
    onChange({
      ...section,
      data: { ...section.data, items: [...items, blank] },
    });
  };

  const removeItem = (itemIdx: number) => {
    onChange({
      ...section,
      data: {
        ...section.data,
        items: items.filter((_, i) => i !== itemIdx),
      },
    });
  };

  if (section.type === "ABOUT") {
    return (
      <div className="space-y-3">
        <textarea
          rows={4}
          value={section.data.content || ""}
          onChange={(e) =>
            onChange({
              ...section,
              data: { ...section.data, content: e.target.value },
            })
          }
          placeholder="Write about your event..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs sm:text-sm"
        />
        <ImageUploader
          label="Section Image (optional)"
          value={section.data.imageUrl || ""}
          onChange={(url) =>
            onChange({
              ...section,
              data: { ...section.data, imageUrl: url },
            })
          }
          aspect="banner"
        />
      </div>
    );
  }

  if (section.type === "VENUE") {
    return (
      <div className="space-y-2.5">
        <input
          type="text"
          value={section.data.heading || ""}
          onChange={(e) =>
            onChange({
              ...section,
              data: { ...section.data, heading: e.target.value },
            })
          }
          placeholder="Venue Heading"
          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        />
        <input
          type="text"
          value={section.data.address || ""}
          onChange={(e) =>
            onChange({
              ...section,
              data: { ...section.data, address: e.target.value },
            })
          }
          placeholder="Full Address or Online Platform"
          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        />
        <textarea
          rows={2}
          value={section.data.instructions || ""}
          onChange={(e) =>
            onChange({
              ...section,
              data: { ...section.data, instructions: e.target.value },
            })
          }
          placeholder="Parking, check-in, or access instructions"
          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        />
        <input
          type="url"
          value={section.data.mapLink || ""}
          onChange={(e) =>
            onChange({
              ...section,
              data: { ...section.data, mapLink: e.target.value },
            })
          }
          placeholder="Google Maps link (optional)"
          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        />
      </div>
    );
  }

  if (section.type === "CONTACT") {
    return (
      <div className="space-y-2.5">
        <input
          type="email"
          value={section.data.email || ""}
          onChange={(e) =>
            onChange({
              ...section,
              data: { ...section.data, email: e.target.value },
            })
          }
          placeholder="Contact Email"
          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        />
        <input
          type="text"
          value={section.data.phone || ""}
          onChange={(e) =>
            onChange({
              ...section,
              data: { ...section.data, phone: e.target.value },
            })
          }
          placeholder="Contact Phone"
          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        />
        <input
          type="text"
          value={section.data.note || ""}
          onChange={(e) =>
            onChange({
              ...section,
              data: { ...section.data, note: e.target.value },
            })
          }
          placeholder="Additional contact note"
          className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        />
      </div>
    );
  }

  if (section.type === "SCHEDULE") {
    return (
      <div className="space-y-3">
        {items.map((item, i) => (
          <div
            key={i}
            className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={item.time || ""}
                onChange={(e) => updateItem(i, "time", e.target.value)}
                placeholder="Time (e.g. 10:00 AM)"
                className="w-32 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
              <button
                type="button"
                onClick={() => removeItem(i)}
                className="text-xs text-rose-600 hover:underline"
              >
                Remove
              </button>
            </div>
            <input
              type="text"
              value={item.title || ""}
              onChange={(e) => updateItem(i, "title", e.target.value)}
              placeholder="Session title"
              className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
            />
            <input
              type="text"
              value={item.speaker || ""}
              onChange={(e) => updateItem(i, "speaker", e.target.value)}
              placeholder="Speaker (optional)"
              className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
            />
            <input
              type="text"
              value={item.description || ""}
              onChange={(e) => updateItem(i, "description", e.target.value)}
              placeholder="Short description"
              className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            addItem({ time: "", title: "", speaker: "", description: "" })
          }
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
        >
          <Plus className="h-3.5 w-3.5" /> Add Schedule Slot
        </button>
      </div>
    );
  }

  if (section.type === "SPEAKERS") {
    return (
      <div className="space-y-3">
        {items.map((item, i) => (
          <div
            key={i}
            className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
          >
            <div className="flex justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Speaker #{i + 1}
              </span>
              <button
                type="button"
                onClick={() => removeItem(i)}
                className="text-xs text-rose-600 hover:underline"
              >
                Remove
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={item.name || ""}
                onChange={(e) => updateItem(i, "name", e.target.value)}
                placeholder="Name"
                className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
              <input
                type="text"
                value={item.role || ""}
                onChange={(e) => updateItem(i, "role", e.target.value)}
                placeholder="Role / Title"
                className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>
            <input
              type="text"
              value={item.company || ""}
              onChange={(e) => updateItem(i, "company", e.target.value)}
              placeholder="Company / Organization"
              className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
            />
            <textarea
              rows={2}
              value={item.bio || ""}
              onChange={(e) => updateItem(i, "bio", e.target.value)}
              placeholder="Short bio"
              className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
            />
            <ImageUploader
              label="Speaker Photo"
              value={item.avatarUrl || ""}
              onChange={(url) => updateItem(i, "avatarUrl", url)}
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            addItem({ name: "", role: "", company: "", bio: "", avatarUrl: "" })
          }
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
        >
          <Plus className="h-3.5 w-3.5" /> Add Speaker
        </button>
      </div>
    );
  }

  if (section.type === "SPONSORS") {
    return (
      <div className="space-y-3">
        {items.map((item, i) => (
          <div
            key={i}
            className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
          >
            <div className="flex justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Sponsor #{i + 1}
              </span>
              <button
                type="button"
                onClick={() => removeItem(i)}
                className="text-xs text-rose-600 hover:underline"
              >
                Remove
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={item.name || ""}
                onChange={(e) => updateItem(i, "name", e.target.value)}
                placeholder="Sponsor Name"
                className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
              <input
                type="text"
                value={item.tier || ""}
                onChange={(e) => updateItem(i, "tier", e.target.value)}
                placeholder="Tier (e.g. Gold)"
                className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
            </div>
            <input
              type="url"
              value={item.websiteUrl || ""}
              onChange={(e) => updateItem(i, "websiteUrl", e.target.value)}
              placeholder="Website URL (https://..., optional)"
              className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
            />
            <ImageUploader
              label="Sponsor Logo"
              value={item.logoUrl || ""}
              onChange={(url) => updateItem(i, "logoUrl", url)}
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() => addItem({ name: "", tier: "", logoUrl: "" })}
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
        >
          <Plus className="h-3.5 w-3.5" /> Add Sponsor
        </button>
      </div>
    );
  }

  // FAQS
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div
          key={i}
          className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
        >
          <div className="flex justify-between">
            <span className="text-xs font-semibold text-slate-600">
              FAQ #{i + 1}
            </span>
            <button
              type="button"
              onClick={() => removeItem(i)}
              className="text-xs text-rose-600 hover:underline"
            >
              Remove
            </button>
          </div>
          <input
            type="text"
            value={item.question || ""}
            onChange={(e) => updateItem(i, "question", e.target.value)}
            placeholder="Question"
            className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
          />
          <textarea
            rows={2}
            value={item.answer || ""}
            onChange={(e) => updateItem(i, "answer", e.target.value)}
            placeholder="Answer"
            className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
          />
        </div>
      ))}
      <button
        type="button"
        onClick={() => addItem({ question: "", answer: "" })}
        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
      >
        <Plus className="h-3.5 w-3.5" /> Add FAQ
      </button>
    </div>
  );
}
