export type EventMode = "ONLINE" | "OFFLINE" | "HYBRID";
export type EventStatus = "DRAFT" | "PUBLISHED" | "CLOSED" | "CANCELLED";

export type FieldType =
  | "SHORT_TEXT"
  | "LONG_TEXT"
  | "EMAIL"
  | "PHONE"
  | "NUMBER"
  | "DROPDOWN"
  | "RADIO"
  | "CHECKBOX"
  | "DATE";

export type LandingTemplate = "modern" | "classic";

export interface ThemeConfig {
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  fontFamily: "sans" | "serif" | "mono";
  buttonStyle: "rounded" | "pill" | "square";
}

export type SectionType =
  | "ABOUT"
  | "SCHEDULE"
  | "SPEAKERS"
  | "SPONSORS"
  | "VENUE"
  | "FAQS"
  | "CONTACT";

export interface ScheduleItem {
  time: string;
  title: string;
  speaker?: string;
  description?: string;
}

export interface SpeakerItem {
  name: string;
  role: string;
  company?: string;
  bio?: string;
  avatarUrl?: string;
}

export interface SponsorItem {
  name: string;
  tier?: string;
  logoUrl?: string;
  websiteUrl?: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface LandingSection {
  id: string;
  type: SectionType;
  title: string;
  enabled: boolean;
  data: {
    content?: string;
    imageUrl?: string;
    heading?: string;
    address?: string;
    instructions?: string;
    mapLink?: string;
    email?: string;
    phone?: string;
    note?: string;
    items?: Array<Record<string, string | undefined>>;
  };
}

export interface LandingPageData {
  template: LandingTemplate;
  themeJson: ThemeConfig;
  heroHeading: string;
  heroSubheading: string;
  highlightsJson: string[];
  sectionsJson: LandingSection[];
}

export interface FormFieldInput {
  id?: string;
  label: string;
  fieldKey: string;
  type: FieldType;
  required: boolean;
  order: number;
  placeholder?: string | null;
  optionsJson?: string[] | null;
  validationJson?: {
    minLength?: number;
    maxLength?: number;
    min?: number;
    max?: number;
  } | null;
}

export interface TicketCategoryInput {
  id?: string;
  name: string;
  description?: string | null;
  quantity: number;
  order: number;
}
