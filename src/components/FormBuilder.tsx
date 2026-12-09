"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type { FieldType, FormFieldInput } from "@/types/event";

interface FormBuilderProps {
  eventId: string;
  initialFields: FormFieldInput[];
}

const FIELD_TYPES: Array<{ value: FieldType; label: string }> = [
  { value: "SHORT_TEXT", label: "Short Text" },
  { value: "LONG_TEXT", label: "Long Text (Paragraph)" },
  { value: "EMAIL", label: "Email" },
  { value: "PHONE", label: "Phone Number" },
  { value: "NUMBER", label: "Number" },
  { value: "DROPDOWN", label: "Dropdown Select" },
  { value: "RADIO", label: "Radio Choice" },
  { value: "CHECKBOX", label: "Checkbox (Multi-select)" },
  { value: "DATE", label: "Date" },
];

const QUICK_PRESETS: Array<Omit<FormFieldInput, "order">> = [
  {
    label: "College / University",
    fieldKey: "college_university",
    type: "SHORT_TEXT",
    required: false,
    placeholder: "e.g. Delhi Technological University",
  },
  {
    label: "Course / Branch",
    fieldKey: "course_branch",
    type: "SHORT_TEXT",
    required: false,
    placeholder: "e.g. B.Tech Computer Science",
  },
  {
    label: "Year of Study",
    fieldKey: "year_of_study",
    type: "DROPDOWN",
    required: false,
    optionsJson: ["1st Year", "2nd Year", "3rd Year", "4th Year", "Postgraduate"],
  },
  {
    label: "Company",
    fieldKey: "company",
    type: "SHORT_TEXT",
    required: false,
    placeholder: "Your current organization",
  },
  {
    label: "Designation",
    fieldKey: "designation",
    type: "SHORT_TEXT",
    required: false,
    placeholder: "e.g. Software Engineer",
  },
  {
    label: "Age",
    fieldKey: "age",
    type: "NUMBER",
    required: false,
    validationJson: { min: 10, max: 120 },
  },
  {
    label: "Gender",
    fieldKey: "gender",
    type: "RADIO",
    required: false,
    optionsJson: ["Male", "Female", "Non-binary", "Prefer not to say"],
  },
  {
    label: "City / Address",
    fieldKey: "address",
    type: "LONG_TEXT",
    required: false,
    placeholder: "Enter your city or mailing address",
  },
];

function makeUniqueKey(label: string, existing: FormFieldInput[]): string {
  const base =
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "") || "custom_field";
  const used = new Set(existing.map((f) => f.fieldKey));
  if (!used.has(base)) return base;
  let counter = 2;
  while (used.has(`${base}_${counter}`)) counter++;
  return `${base}_${counter}`;
}

export function FormBuilder({ eventId, initialFields }: FormBuilderProps) {
  const [fields, setFields] = useState<FormFieldInput[]>(initialFields);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function addBlankField() {
    const label = `Custom Field ${fields.length + 1}`;
    setFields([
      ...fields,
      {
        label,
        fieldKey: makeUniqueKey(label, fields),
        type: "SHORT_TEXT",
        required: false,
        order: fields.length,
        placeholder: "",
      },
    ]);
  }

  function addPreset(preset: Omit<FormFieldInput, "order">) {
    const uniqueKey = makeUniqueKey(preset.fieldKey, fields);
    setFields([
      ...fields,
      {
        ...preset,
        fieldKey: uniqueKey,
        order: fields.length,
      },
    ]);
  }

  function moveField(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= fields.length) return;
    const copy = [...fields];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setFields(copy.map((f, i) => ({ ...f, order: i })));
  }

  function removeField(index: number) {
    setFields(
      fields
        .filter((_, i) => i !== index)
        .map((f, i) => ({ ...f, order: i }))
    );
  }

  function updateField(index: number, patch: Partial<FormFieldInput>) {
    const copy = [...fields];
    const current = { ...copy[index], ...patch };

    if (
      (current.type === "DROPDOWN" ||
        current.type === "RADIO" ||
        current.type === "CHECKBOX") &&
      (!current.optionsJson || current.optionsJson.length === 0)
    ) {
      current.optionsJson = ["Option 1", "Option 2"];
    }

    copy[index] = current;
    setFields(copy);
  }

  async function handleSave() {
    setMessage(null);
    setError(null);

    for (const f of fields) {
      if (!f.label.trim()) {
        setError("Every form field must have a non-empty label.");
        return;
      }
      if (
        f.type === "DROPDOWN" ||
        f.type === "RADIO" ||
        f.type === "CHECKBOX"
      ) {
        const cleaned = (f.optionsJson || []).map((o) => o.trim()).filter(Boolean);
        if (cleaned.length === 0) {
          setError(`Field "${f.label}" needs at least one non-empty option.`);
          return;
        }
      }
    }

    const sanitizedFields = fields.map((f, index) => ({
      ...f,
      order: index,
      label: f.label.trim(),
      optionsJson:
        f.type === "DROPDOWN" || f.type === "RADIO" || f.type === "CHECKBOX"
          ? (f.optionsJson || []).map((o) => o.trim()).filter(Boolean)
          : null,
    }));

    setSaving(true);
    try {
      const res = await fetch(`/api/events/${eventId}/form`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields: sanitizedFields }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save form fields.");
        return;
      }
      setFields(data.formFields);
      setMessage("Registration form saved!");
    } catch {
      setError("Network error while saving form.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Registration Form Fields ({fields.length})
          </h2>
          <p className="text-xs text-slate-500">
            Configure what participants fill out on your public event page.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={addBlankField}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            Add Custom Field
          </button>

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
            {saving ? "Saving..." : "Save Form"}
          </button>
        </div>
      </div>

      {message && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {message}
          </span>
          <Link
            href={`/dashboard/events/${eventId}/tickets`}
            className="font-semibold underline"
          >
            Next: Set Ticket Categories →
          </Link>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Quick Presets */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Quick-Add Participant Fields
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {QUICK_PRESETS.map((preset) => (
            <button
              key={preset.fieldKey}
              type="button"
              onClick={() => addPreset(preset)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              <Plus className="h-3 w-3" />
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Field Editor List */}
        <div className="space-y-3 lg:col-span-7">
          {fields.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-sm text-slate-600">
                No fields yet. Click &ldquo;Add Custom Field&rdquo; or pick a preset above.
              </p>
            </div>
          ) : (
            fields.map((field, idx) => {
              const hasOptions =
                field.type === "DROPDOWN" ||
                field.type === "RADIO" ||
                field.type === "CHECKBOX";
              const supportsTextRules =
                field.type === "SHORT_TEXT" || field.type === "LONG_TEXT";
              const supportsNumberRules = field.type === "NUMBER";

              return (
                <div
                  key={field.fieldKey}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <span className="text-xs font-semibold text-slate-500">
                      Field #{idx + 1} •{" "}
                      <code className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
                        {field.fieldKey}
                      </code>
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => moveField(idx, -1)}
                        disabled={idx === 0}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                        title="Move up"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveField(idx, 1)}
                        disabled={idx === fields.length - 1}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                        title="Move down"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeField(idx)}
                        className="rounded p-1 text-rose-500 hover:bg-rose-50"
                        title="Remove field"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-600">
                        Field Label
                      </label>
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) => {
                          const newLabel = e.target.value;
                          updateField(idx, {
                            label: newLabel,
                          });
                        }}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600">
                        Field Type
                      </label>
                      <select
                        value={field.type}
                        onChange={(e) =>
                          updateField(idx, {
                            type: e.target.value as FieldType,
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                      >
                        {FIELD_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {!hasOptions && field.type !== "DATE" && (
                      <div>
                        <label className="block text-xs font-medium text-slate-600">
                          Placeholder (optional)
                        </label>
                        <input
                          type="text"
                          value={field.placeholder || ""}
                          onChange={(e) =>
                            updateField(idx, { placeholder: e.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                        />
                      </div>
                    )}

                    <div className="flex items-end pb-1.5">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={field.required}
                          onChange={(e) =>
                            updateField(idx, { required: e.target.checked })
                          }
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                        />
                        Mandatory field
                      </label>
                    </div>
                  </div>

                  {(supportsTextRules || supportsNumberRules) && (
                    <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600">
                          {supportsNumberRules ? "Minimum Value" : "Min Length"}
                        </label>
                        <input
                          type="number"
                          min={supportsTextRules ? 0 : undefined}
                          value={
                            supportsNumberRules
                              ? field.validationJson?.min ?? ""
                              : field.validationJson?.minLength ?? ""
                          }
                          onChange={(e) => {
                            const val =
                              e.target.value === ""
                                ? undefined
                                : Number(e.target.value);
                            updateField(idx, {
                              validationJson: {
                                ...field.validationJson,
                                ...(supportsNumberRules
                                  ? { min: val }
                                  : { minLength: val }),
                              },
                            });
                          }}
                          placeholder="Optional"
                          className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-slate-600">
                          {supportsNumberRules ? "Maximum Value" : "Max Length"}
                        </label>
                        <input
                          type="number"
                          min={supportsTextRules ? 1 : undefined}
                          value={
                            supportsNumberRules
                              ? field.validationJson?.max ?? ""
                              : field.validationJson?.maxLength ?? ""
                          }
                          onChange={(e) => {
                            const val =
                              e.target.value === ""
                                ? undefined
                                : Number(e.target.value);
                            updateField(idx, {
                              validationJson: {
                                ...field.validationJson,
                                ...(supportsNumberRules
                                  ? { max: val }
                                  : { maxLength: val }),
                              },
                            });
                          }}
                          placeholder="Optional"
                          className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  {hasOptions && (
                    <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-xs font-semibold text-slate-700">
                        Options
                      </p>
                      <div className="mt-2 space-y-2">
                        {(field.optionsJson || []).map((opt, optIdx) => (
                          <div key={optIdx} className="flex items-center gap-2">
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) => {
                                const nextOpts = [...(field.optionsJson || [])];
                                nextOpts[optIdx] = e.target.value;
                                updateField(idx, { optionsJson: nextOpts });
                              }}
                              className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs"
                            />
                            <button
                              type="button"
                              disabled={(field.optionsJson || []).length <= 1}
                              onClick={() => {
                                const nextOpts = (field.optionsJson || []).filter(
                                  (_, i) => i !== optIdx
                                );
                                updateField(idx, { optionsJson: nextOpts });
                              }}
                              className="text-xs text-rose-600 hover:underline disabled:opacity-35"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            updateField(idx, {
                              optionsJson: [
                                ...(field.optionsJson || []),
                                `Option ${(field.optionsJson?.length || 0) + 1}`,
                              ],
                            })
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" /> Add Option
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Live Form Preview */}
        <div className="lg:col-span-5">
          <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="border-b border-slate-100 pb-3 text-sm font-bold text-slate-900">
              Live Form Preview
            </h3>
            <div className="mt-4 space-y-4">
              {fields.map((field, idx) => (
                <div key={idx}>
                  <label className="block text-xs font-semibold text-slate-700">
                    {field.label}
                    {field.required && (
                      <span className="ml-1 text-rose-500">*</span>
                    )}
                  </label>
                  {field.type === "LONG_TEXT" ? (
                    <textarea
                      disabled
                      rows={2}
                      placeholder={field.placeholder || ""}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                    />
                  ) : field.type === "DROPDOWN" ? (
                    <select
                      disabled
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                    >
                      <option>Select {field.label}...</option>
                      {(field.optionsJson || []).map((o, i) => (
                        <option key={i}>{o}</option>
                      ))}
                    </select>
                  ) : field.type === "RADIO" ? (
                    <div className="mt-1.5 space-y-1">
                      {(field.optionsJson || []).map((o, i) => (
                        <label
                          key={i}
                          className="flex items-center gap-2 text-xs text-slate-600"
                        >
                          <input type="radio" disabled name={`prev-${idx}`} />
                          {o}
                        </label>
                      ))}
                    </div>
                  ) : field.type === "CHECKBOX" ? (
                    <div className="mt-1.5 space-y-1">
                      {(field.optionsJson || []).map((o, i) => (
                        <label
                          key={i}
                          className="flex items-center gap-2 text-xs text-slate-600"
                        >
                          <input type="checkbox" disabled />
                          {o}
                        </label>
                      ))}
                    </div>
                  ) : (
                    <input
                      disabled
                      type={
                        field.type === "EMAIL"
                          ? "email"
                          : field.type === "NUMBER"
                          ? "number"
                          : field.type === "DATE"
                          ? "date"
                          : "text"
                      }
                      placeholder={field.placeholder || ""}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
