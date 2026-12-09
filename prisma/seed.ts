import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { createDefaultLandingPage } from "../src/lib/defaults";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@techspark.org";
  const passwordHash = await bcrypt.hash("Demo@1234", 12);

  const org = await prisma.organization.upsert({
    where: { email },
    update: {},
    create: {
      name: "TechSpark Community",
      email,
      phone: "+91 98765 43210",
      passwordHash,
      description:
        "A developer and student community organizing hackathons, workshops, and annual tech summits.",
    },
  });

  const existingEvent = await prisma.event.findUnique({
    where: { slug: "techfest-2026" },
  });

  if (!existingEvent) {
    const now = new Date();
    const eventDate = new Date(now.getTime() + 21 * 24 * 60 * 60 * 1000);
    const regStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const regEnd = new Date(now.getTime() + 20 * 24 * 60 * 60 * 1000);

    const landing = createDefaultLandingPage({
      title: "TechFest 2026: Build the Future",
      description:
        "Join 500+ builders, designers, and engineers for a full day of talks, hands-on AI & cloud workshops, and live project demos.",
      venue: "Bengaluru International Convention Centre, Hall B",
      contactEmail: "events@techspark.org",
      contactPhone: "+91 98765 43210",
      mode: "HYBRID",
    });

    const event = await prisma.event.create({
      data: {
        organizationId: org.id,
        slug: "techfest-2026",
        title: "TechFest 2026: Build the Future",
        description:
          "Join 500+ builders, designers, and engineers for a full day of talks, hands-on AI & cloud workshops, and live project demos.",
        category: "Technology & Conference",
        eventDate,
        startTime: "09:30",
        endTime: "18:00",
        mode: "HYBRID",
        venue: "Bengaluru International Convention Centre, Hall B",
        organizerName: "TechSpark Community",
        contactEmail: "events@techspark.org",
        contactPhone: "+91 98765 43210",
        status: "PUBLISHED",
        maxCapacity: 250,
        registrationStart: regStart,
        registrationEnd: regEnd,
        landingPageConfig: {
          create: {
            template: landing.template,
            themeJson: landing.themeJson as object,
            heroHeading: landing.heroHeading,
            heroSubheading: landing.heroSubheading,
            highlightsJson: landing.highlightsJson,
            sectionsJson: landing.sectionsJson as object[],
          },
        },
        formFields: {
          create: [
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
            {
              label: "Role / Track Interest",
              fieldKey: "track_interest",
              type: "DROPDOWN",
              required: true,
              order: 4,
              optionsJson: [
                "Full-Stack Engineering",
                "AI & Machine Learning",
                "Cloud & DevOps",
                "Product Design",
              ],
            },
          ],
        },
        ticketCategories: {
          create: [
            {
              name: "General Pass",
              description: "Full access to keynotes, booths, and networking.",
              quantity: 120,
              order: 0,
            },
            {
              name: "Student Pass",
              description: "Reserved for college & university students.",
              quantity: 100,
              order: 1,
            },
            {
              name: "VIP Pass",
              description: "Front-row seating + speaker lounge access.",
              quantity: 30,
              order: 2,
            },
          ],
        },
      },
      include: {
        ticketCategories: true,
      },
    });

    const sampleParticipants = [
      { name: "Aarav Mehta", email: "aarav@example.com", phone: "+91 98111 22334", track: "Full-Stack Engineering", org: "IIT Delhi", catIdx: 1, daysAgo: 5 },
      { name: "Priya Nair", email: "priya@example.com", phone: "+91 98222 33445", track: "AI & Machine Learning", org: "CloudScale Labs", catIdx: 0, daysAgo: 4 },
      { name: "Rohan Kulkarni", email: "rohan@example.com", phone: "+91 98333 44556", track: "Cloud & DevOps", org: "FinEdge", catIdx: 2, daysAgo: 4 },
      { name: "Sneha Iyer", email: "sneha@example.com", phone: "+91 98444 55667", track: "Product Design", org: "NID", catIdx: 1, daysAgo: 3 },
      { name: "Vikram Rao", email: "vikram@example.com", phone: "+91 98555 66778", track: "Full-Stack Engineering", org: "BuildFast", catIdx: 0, daysAgo: 2 },
      { name: "Ananya Verma", email: "ananya@example.com", phone: "+91 98666 77889", track: "AI & Machine Learning", org: "RVCE", catIdx: 1, daysAgo: 1 },
      { name: "Kabir Singh", email: "kabir@example.com", phone: "+91 98777 88990", track: "Cloud & DevOps", org: "NextWave", catIdx: 0, daysAgo: 0 },
    ];

    for (let i = 0; i < sampleParticipants.length; i++) {
      const p = sampleParticipants[i];
      const ticket = event.ticketCategories[p.catIdx] || event.ticketCategories[0];
      const createdAt = new Date(now.getTime() - p.daysAgo * 24 * 60 * 60 * 1000);
      await prisma.registration.create({
        data: {
          registrationCode: `REG-TF26-${String(1001 + i)}`,
          eventId: event.id,
          ticketCategoryId: ticket.id,
          participantName: p.name,
          participantEmail: p.email,
          participantPhone: p.phone,
          createdAt,
          responsesJson: {
            full_name: p.name,
            email: p.email,
            phone: p.phone,
            organization_name: p.org,
            track_interest: p.track,
          },
        },
      });
    }
  }

  console.log("Seed completed: demo@techspark.org / Demo@1234");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
