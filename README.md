# EventFlow — Event Management & Registration Platform

A full-stack multi-tenant Event Management & Registration Platform where organizations sign up, create events, design custom no-code landing pages, configure dynamic registration forms, manage free ticket categories with capacity limits, publish shareable event URLs, issue QR code passes, and manage participants from a dashboard.

---

## Tech Stack & Rationale

| Layer | Technology | Why It Was Chosen |
| :--- | :--- | :--- |
| **Full-Stack Framework** | **Next.js 15 (App Router + TypeScript)** | Unified frontend and backend with Server Components for fast public event SSR, Route Handlers for REST APIs, and end-to-end type safety. |
| **Database & ORM** | **PostgreSQL + Prisma ORM** | **Relational + JSONB hybrid:** PostgreSQL enforces strict foreign keys and multi-tenant ownership (`Organization → Event → TicketCategory → Registration`) and supports `Serializable` transactions to prevent ticket overbooking under concurrent registrations, while `JSONB` cleanly stores flexible landing page sections and dynamic form answers. |
| **Authentication** | **HTTP-only JWT (`jose`) + `bcryptjs`** | Stateless signed session cookies (`httpOnly`, `sameSite: lax`) combined with salted bcrypt password hashing (12 rounds) and server-side `requireOwnedEvent()` tenant checks. |
| **Validation** | **Zod + Shared Dynamic Validator** | Identical schema validation runs on both client and server for auth, event details, builder configs, and dynamic participant forms. |
| **Styling & UI** | **Tailwind CSS + Lucide Icons** | Responsive mobile, tablet, and desktop layouts with clean loading skeletons, empty states, and accessible form controls. |
| **Email** | **Nodemailer (SMTP)** | Works with Gmail SMTP, Mailtrap, or any standard SMTP server, with automatic console sandbox fallback if SMTP credentials are omitted locally. |
| **Bonus Features** | **`qrcode` + Custom SVG Chart** | Generates downloadable PNG QR passes on the confirmation page and renders a daily registrations-over-time bar chart per event. |

---

## Database Schema (ER Diagram)

```mermaid
erDiagram
    Organization ||--o{ Event : owns
    Event ||--|| LandingPageConfig : has
    Event ||--o{ FormField : defines
    Event ||--o{ TicketCategory : offers
    Event ||--o{ Registration : collects
    TicketCategory ||--o{ Registration : categorizes

    Organization {
        string id PK
        string name
        string email UK
        string phone
        string passwordHash
        string logoUrl
        string description
        datetime createdAt
    }

    Event {
        string id PK
        string organizationId FK
        string slug UK
        string title
        string description
        string category
        datetime eventDate
        string startTime
        string endTime
        enum mode
        string venue
        string organizerName
        string contactEmail
        string contactPhone
        string bannerUrl
        string logoUrl
        enum status
        int maxCapacity
        datetime registrationStart
        datetime registrationEnd
    }

    LandingPageConfig {
        string id PK
        string eventId UK
        string template
        json themeJson
        string heroHeading
        string heroSubheading
        json highlightsJson
        json sectionsJson
    }

    FormField {
        string id PK
        string eventId FK
        string label
        string fieldKey
        enum type
        boolean required
        int order
        string placeholder
        json optionsJson
        json validationJson
    }

    TicketCategory {
        string id PK
        string eventId FK
        string name
        string description
        int quantity
        int order
    }

    Registration {
        string id PK
        string registrationCode UK
        string eventId FK
        string ticketCategoryId FK
        string participantName
        string participantEmail
        string participantPhone
        json responsesJson
        datetime createdAt
    }
```

---

## Local Setup Steps

### Prerequisites
- **Node.js 18+** (Node 20+ recommended)
- **PostgreSQL 14+** (local Postgres or free cloud Postgres like Neon / Supabase / Railway)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your PostgreSQL connection string and JWT secret:
```bash
cp .env.example .env
```

Key variables in `.env`:
- `DATABASE_URL` — PostgreSQL connection URL
- `JWT_SECRET` — Random secret string (32+ characters)
- `NEXT_PUBLIC_APP_URL` — Base URL (e.g. `http://localhost:3000`)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — Optional for local dev (emails log to server console if omitted)

### 3. Push Database Schema & Seed Demo Data
```bash
npx prisma generate
npx prisma db push
npm run db:seed
```

### 4. Start the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Test Credentials

After running `npm run db:seed`, you can sign in with:
- **Email:** `demo@techspark.org`
- **Password:** `Demo@1234`
- **Seeded Public Event URL:** `/event/techfest-2026`

---

## Features Completed vs. Skipped

### Completed (Core Modules 1–9 + UI/UX + Selected Bonus)
- **Module 1 (Organization Auth & Isolation):** Sign up with org logo & description, login, logout, HTTP-only JWT sessions, bcrypt hashing, and strict server-side `requireOwnedEvent()` isolation.
- **Module 2 (Organization Dashboard):** KPI cards (total events, active events, total registrations), upcoming/past event lists, recent registrations feed, and quick create CTA.
- **Module 3 (Event Creation):** 3-step creation & edit flow with auto-generated URL slug availability checking, online/offline/hybrid modes, and banner/logo upload.
- **Module 4 (Landing Page Builder):** 2 selectable templates (`Modern Hero` and `Classic Conference`), custom primary/accent/background colors, font family & button style controls, editable hero/highlights, modular section manager (About, Schedule, Speakers, Sponsors, Venue, FAQs, Contact) with add/remove/toggle/reorder, and live preview.
- **Module 5 (Dynamic Registration Form Builder):** All 9 required field types (`short text`, `long text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`), quick presets, custom options editor, mandatory toggle, reorder/remove, and shared client + server validation.
- **Module 6 (Ticket Categories & Capacity):** Multiple free ticket categories per event, per-category limits, overall max capacity, registration start/end dates, live remaining seats, and automatic close on sold-out or past deadline.
- **Module 7 (Publishing & Public Link):** Readable unique slug URLs (`/event/[slug]`), public access without login, publish/unpublish/close/cancel lifecycle actions.
- **Module 8 (Participant Registration & Bonus QR Ticket):** Atomic transactional booking, unique registration ID (`REG-YYYY-XXXXXX`), confirmation page, Nodemailer confirmation email, and **downloadable PNG QR code pass + print view**.
- **Module 9 (Event Management Dashboard & Bonus Chart):** Per-event stats, ticket breakdown bars, **registrations-over-time chart**, participant search (name/email/phone/ID), ticket category & date-range filters, participant detail modal, and CSV export with formula-injection escaping.
- **Module 11 (UI/UX):** Mobile/tablet/desktop responsive layout, client + server validation, loading skeletons, empty states, and clear error banners.

### Skipped / Not Implemented
- **Module 10 (Platform Admin Panel):** Skipped to focus on end-to-end polish of Core Modules 1–9.
- **Bonus Extras Skipped:** Drag-and-drop section reordering (implemented with accessible up/down buttons), file-upload custom form field type, and automated test suite.

---

## Assumptions & Known Issues

1. **Local File Storage:** Uploaded images (org logos, event banners, speaker/sponsor photos) are saved to `public/uploads/` for zero-config local setup. For ephemeral serverless hosts like Vercel, pasting external image URLs (already supported in `ImageUploader`) or swapping `src/app/api/upload/route.ts` to Cloudinary/S3 is recommended.
2. **Email Sandbox Fallback:** When `SMTP_USER` / `SMTP_PASS` are not set in `.env`, confirmation emails log cleanly to the server console instead of failing registration.
3. **Participant Identification in Dynamic Forms:** Because organizations can customize or remove form fields, `extractParticipantSummary()` in `src/lib/validation.ts` infers participant name, email, and phone from matching field keys/types for dashboard search and confirmation emails.
4. **Known Limitations:** In this build environment, shell execution was restricted (`Access is denied`), so `npm install`, Prisma schema push, and `npm run build` should be executed locally following the setup steps above.
