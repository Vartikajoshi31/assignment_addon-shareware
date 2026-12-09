import { z } from "zod";
import type { FormFieldInput } from "@/types/event";

export function isSafeUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/uploads/")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const optionalSafeUrlSchema = z
  .string()
  .trim()
  .max(2048, "URL is too long")
  .refine(isSafeUrl, "URL must start with http://, https://, or /uploads/")
  .optional()
  .nullable();

export const orgSignupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Organization name must be at least 2 characters")
    .max(120, "Organization name must be 120 characters or fewer"),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .toLowerCase(),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d\s()-]{7,20}$/, "Please enter a valid phone number"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password must be 100 characters or fewer"),
  logoUrl: optionalSafeUrlSchema,
  description: z
    .string()
    .trim()
    .max(1000, "Description must be 1000 characters or fewer")
    .optional()
    .nullable(),
});

export const orgLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const eventSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "Event name must be at least 3 characters")
      .max(150, "Event name must be 150 characters or fewer"),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
        "URL slug may only contain lowercase letters, numbers, and hyphens"
      )
      .min(3, "URL slug must be at least 3 characters")
      .max(100, "URL slug must be 100 characters or fewer"),
    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters")
      .max(5000, "Description must be 5000 characters or fewer"),
    category: z.string().trim().min(2, "Category is required").max(80),
    eventDate: z
      .string()
      .min(1, "Event date is required")
      .refine((v) => !Number.isNaN(Date.parse(v)), "Please enter a valid event date"),
    startTime: z
      .string()
      .regex(/^\d{2}:\d{2}$/, "Start time must be in HH:MM format"),
    endTime: z
      .string()
      .regex(/^\d{2}:\d{2}$/, "End time must be in HH:MM format"),
    mode: z.enum(["ONLINE", "OFFLINE", "HYBRID"]),
    venue: z
      .string()
      .trim()
      .min(2, "Venue or meeting location is required")
      .max(300, "Venue must be 300 characters or fewer"),
    organizerName: z
      .string()
      .trim()
      .min(2, "Organizer name is required")
      .max(120),
    contactEmail: z.string().trim().email("Valid contact email is required"),
    contactPhone: z
      .string()
      .trim()
      .regex(/^[+\d\s()-]{7,20}$/, "Valid contact phone is required"),
    bannerUrl: optionalSafeUrlSchema,
    logoUrl: optionalSafeUrlSchema,
    maxCapacity: z.number().int().positive().nullable().optional(),
    registrationStart: z.string().nullable().optional(),
    registrationEnd: z.string().nullable().optional(),
  })
  .refine((data) => data.endTime > data.startTime, {
    message: "End time must be after start time",
    path: ["endTime"],
  });

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

export function validateDynamicFormResponses(
  fields: FormFieldInput[],
  responses: Record<string, unknown>
): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};

  for (const field of fields) {
    const raw = responses[field.fieldKey];
    const strVal = typeof raw === "string" ? raw.trim() : "";
    const arrVal = Array.isArray(raw)
      ? raw.filter((v) => typeof v === "string" && v.trim() !== "")
      : [];

    const isEmpty =
      field.type === "CHECKBOX"
        ? field.optionsJson && field.optionsJson.length > 0
          ? arrVal.length === 0
          : raw !== true && strVal === ""
        : strVal === "";

    if (field.required && isEmpty) {
      errors[field.fieldKey] = `${field.label} is required`;
      continue;
    }

    if (isEmpty) continue;

    switch (field.type) {
      case "EMAIL":
        if (!EMAIL_REGEX.test(strVal)) {
          errors[field.fieldKey] = "Please enter a valid email address";
        }
        break;
      case "PHONE":
        if (!PHONE_REGEX.test(strVal)) {
          errors[field.fieldKey] = "Please enter a valid phone number";
        }
        break;
      case "NUMBER": {
        const num = Number(strVal);
        if (Number.isNaN(num)) {
          errors[field.fieldKey] = `${field.label} must be a valid number`;
        } else {
          if (
            field.validationJson?.min !== undefined &&
            num < field.validationJson.min
          ) {
            errors[field.fieldKey] = `${field.label} must be at least ${field.validationJson.min}`;
          }
          if (
            field.validationJson?.max !== undefined &&
            num > field.validationJson.max
          ) {
            errors[field.fieldKey] = `${field.label} must be at most ${field.validationJson.max}`;
          }
        }
        break;
      }
      case "SHORT_TEXT":
      case "LONG_TEXT": {
        if (
          field.validationJson?.minLength &&
          strVal.length < field.validationJson.minLength
        ) {
          errors[field.fieldKey] = `${field.label} must be at least ${field.validationJson.minLength} characters`;
        }
        if (
          field.validationJson?.maxLength &&
          strVal.length > field.validationJson.maxLength
        ) {
          errors[field.fieldKey] = `${field.label} must be at most ${field.validationJson.maxLength} characters`;
        }
        break;
      }
      case "DROPDOWN":
      case "RADIO":
        if (
          field.optionsJson &&
          field.optionsJson.length > 0 &&
          !field.optionsJson.includes(strVal)
        ) {
          errors[field.fieldKey] = `Please select a valid option for ${field.label}`;
        }
        break;
      case "CHECKBOX":
        if (field.optionsJson && field.optionsJson.length > 0) {
          const invalidChoice = arrVal.some(
            (choice) => !field.optionsJson?.includes(choice)
          );
          if (invalidChoice) {
            errors[field.fieldKey] = `Invalid option selected for ${field.label}`;
          }
        }
        break;
      case "DATE":
        if (Number.isNaN(Date.parse(strVal))) {
          errors[field.fieldKey] = `Please enter a valid date for ${field.label}`;
        }
        break;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function extractParticipantSummary(
  fields: FormFieldInput[],
  responses: Record<string, unknown>
): { name: string; email: string; phone: string | null } {
  const findValue = (
    predicate: (f: FormFieldInput) => boolean
  ): string | null => {
    const match = fields.find(predicate);
    if (!match) return null;
    const val = responses[match.fieldKey];
    return typeof val === "string" && val.trim() ? val.trim() : null;
  };

  const name =
    findValue((f) => /^(full_?name|name)$/i.test(f.fieldKey)) ||
    findValue((f) => /name/i.test(f.label) && f.type === "SHORT_TEXT") ||
    findValue((f) => f.type === "SHORT_TEXT") ||
    "Participant";

  const email =
    findValue((f) => f.type === "EMAIL") ||
    findValue((f) => /email/i.test(f.fieldKey)) ||
    "";

  const phone =
    findValue((f) => f.type === "PHONE") ||
    findValue((f) => /phone|mobile/i.test(f.fieldKey)) ||
    null;

  return { name, email, phone };
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
