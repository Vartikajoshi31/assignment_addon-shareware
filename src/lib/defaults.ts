import type {
  FormFieldInput,
  LandingPageData,
  LandingSection,
  ThemeConfig,
} from "@/types/event";

export const DEFAULT_THEME: ThemeConfig = {
  primaryColor: "#4f46e5",
  accentColor: "#0ea5e9",
  backgroundColor: "#f8fafc",
  fontFamily: "sans",
  buttonStyle: "rounded",
};

export function createDefaultLandingPage(event: {
  title: string;
  description: string;
  venue: string;
  contactEmail: string;
  contactPhone: string;
  mode: string;
}): LandingPageData {
  const sections: LandingSection[] = [
    {
      id: "sec-about",
      type: "ABOUT",
      title: "About the Event",
      enabled: true,
      data: {
        content: event.description,
      },
    },
    {
      id: "sec-schedule",
      type: "SCHEDULE",
      title: "Event Schedule",
      enabled: true,
      data: {
        items: [
          {
            time: "09:30 AM",
            title: "Check-in & Welcome Coffee",
            speaker: "Organizing Team",
            description: "Badge pickup and networking.",
          },
          {
            time: "10:00 AM",
            title: "Opening Keynote",
            speaker: "Featured Guest",
            description: "Kickoff session and event overview.",
          },
        ],
      },
    },
    {
      id: "sec-speakers",
      type: "SPEAKERS",
      title: "Speakers & Guests",
      enabled: true,
      data: {
        items: [
          {
            name: "Dr. Ananya Sharma",
            role: "Keynote Speaker",
            company: "Tech Innovations Lab",
            bio: "Leading product engineering and developer ecosystems.",
            avatarUrl: "",
          },
        ],
      },
    },
    {
      id: "sec-sponsors",
      type: "SPONSORS",
      title: "Sponsors & Partners",
      enabled: false,
      data: {
        items: [
          {
            name: "Community Partner",
            tier: "Gold Sponsor",
            logoUrl: "",
            websiteUrl: "",
          },
        ],
      },
    },
    {
      id: "sec-venue",
      type: "VENUE",
      title: "Venue Details",
      enabled: true,
      data: {
        heading: event.mode === "ONLINE" ? "Online Event Access" : "Event Venue",
        address: event.venue,
        instructions:
          event.mode === "ONLINE"
            ? "Join link will be included in your confirmation email."
            : "Please carry your digital QR ticket for quick entry at the registration desk.",
        mapLink: "",
      },
    },
    {
      id: "sec-faqs",
      type: "FAQS",
      title: "Frequently Asked Questions",
      enabled: true,
      data: {
        items: [
          {
            question: "Is registration free?",
            answer: "Yes! All ticket categories for this event are completely free.",
          },
          {
            question: "Will I receive a confirmation ticket?",
            answer:
              "Yes, upon registering you will immediately receive a unique registration ID and a downloadable QR code ticket.",
          },
        ],
      },
    },
    {
      id: "sec-contact",
      type: "CONTACT",
      title: "Contact Information",
      enabled: true,
      data: {
        email: event.contactEmail,
        phone: event.contactPhone,
        note: "Reach out to our organizing team for group queries or accessibility requests.",
      },
    },
  ];

  return {
    template: "modern",
    themeJson: DEFAULT_THEME,
    heroHeading: event.title,
    heroSubheading: "Join us for an unforgettable experience. Reserve your free spot today.",
    highlightsJson: ["Free Entry", "Instant QR Pass", "Networking & Sessions"],
    sectionsJson: sections,
  };
}

export const DEFAULT_FORM_FIELDS: FormFieldInput[] = [
  {
    label: "Full Name",
    fieldKey: "full_name",
    type: "SHORT_TEXT",
    required: true,
    order: 0,
    placeholder: "Enter your full name",
  },
  {
    label: "Email Address",
    fieldKey: "email",
    type: "EMAIL",
    required: true,
    order: 1,
    placeholder: "you@example.com",
  },
  {
    label: "Phone Number",
    fieldKey: "phone",
    type: "PHONE",
    required: true,
    order: 2,
    placeholder: "+91 98765 43210",
  },
  {
    label: "College / Company",
    fieldKey: "organization_name",
    type: "SHORT_TEXT",
    required: false,
    order: 3,
    placeholder: "Your institution or organization",
  },
];
