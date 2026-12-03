import { PrismaClient, AppPhase, ShowVoteCounts } from "@prisma/client";
import { AFRICAN_COUNTRY_CODES, CATEGORY_SLUGS } from "./seed-data";

const prisma = new PrismaClient();

const CATEGORY_META: Record<
  (typeof CATEGORY_SLUGS)[number],
  { nameEn: string; nameFr: string; isPeoplesChoice?: boolean }
> = {
  "agriculture-food": {
    nameEn: "Agriculture & Food Systems",
    nameFr: "Agriculture et systèmes alimentaires",
  },
  "education-mentorship": {
    nameEn: "Education & Mentorship",
    nameFr: "Éducation et mentorat",
  },
  "health-wellness": {
    nameEn: "Health & Wellness",
    nameFr: "Santé et bien-être",
  },
  "climate-environment": {
    nameEn: "Climate & Environment",
    nameFr: "Climat et environnement",
  },
  entrepreneurship: {
    nameEn: "Entrepreneurship & Enterprise",
    nameFr: "Entrepreneuriat et entreprise",
  },
  "tech-innovation": {
    nameEn: "Technology & Innovation",
    nameFr: "Technologie et innovation",
  },
  "arts-culture": {
    nameEn: "Arts & Culture",
    nameFr: "Arts et culture",
  },
  "community-leadership": {
    nameEn: "Community Leadership",
    nameFr: "Leadership communautaire",
  },
  "peace-justice": {
    nameEn: "Peace & Justice",
    nameFr: "Paix et justice",
  },
  "media-storytelling": {
    nameEn: "Media & Storytelling",
    nameFr: "Médias et narration",
  },
  sports: {
    nameEn: "Sports & Movement",
    nameFr: "Sport et mouvement",
  },
  "youth-empowerment": {
    nameEn: "Youth Empowerment",
    nameFr: "Autonomisation des jeunes",
  },
  "peoples-choice": {
    nameEn: "People's Choice",
    nameFr: "Choix du public",
    isPeoplesChoice: true,
  },
};

const CATEGORIES = CATEGORY_SLUGS.map((slug, index) => ({
  slug,
  sortOrder: index + 1,
  ...CATEGORY_META[slug],
}));

const COUNTRY_NAMES: Record<(typeof AFRICAN_COUNTRY_CODES)[number], string> = {
  DZ: "Algeria",
  AO: "Angola",
  BJ: "Benin",
  BW: "Botswana",
  BF: "Burkina Faso",
  BI: "Burundi",
  CV: "Cabo Verde",
  CM: "Cameroon",
  CF: "Central African Republic",
  TD: "Chad",
  KM: "Comoros",
  CG: "Congo",
  CI: "Côte d'Ivoire",
  CD: "Democratic Republic of the Congo",
  DJ: "Djibouti",
  EG: "Egypt",
  GQ: "Equatorial Guinea",
  ER: "Eritrea",
  SZ: "Eswatini",
  ET: "Ethiopia",
  GA: "Gabon",
  GM: "Gambia",
  GH: "Ghana",
  GN: "Guinea",
  GW: "Guinea-Bissau",
  KE: "Kenya",
  LS: "Lesotho",
  LR: "Liberia",
  LY: "Libya",
  MG: "Madagascar",
  MW: "Malawi",
  ML: "Mali",
  MR: "Mauritania",
  MU: "Mauritius",
  MA: "Morocco",
  MZ: "Mozambique",
  NA: "Namibia",
  NE: "Niger",
  NG: "Nigeria",
  RW: "Rwanda",
  ST: "São Tomé and Príncipe",
  SN: "Senegal",
  SC: "Seychelles",
  SL: "Sierra Leone",
  SO: "Somalia",
  ZA: "South Africa",
  SS: "South Sudan",
  SD: "Sudan",
  TZ: "Tanzania",
  TG: "Togo",
  TN: "Tunisia",
  UG: "Uganda",
  ZM: "Zambia",
  ZW: "Zimbabwe",
};

const AFRICAN_COUNTRIES = AFRICAN_COUNTRY_CODES.map((code) => ({
  code,
  name: COUNTRY_NAMES[code],
}));

async function main() {
  await prisma.settings.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      phase: AppPhase.nominations_open,
      showVoteCounts: ShowVoteCounts.hidden,
      nominationsOpenAt: new Date("2026-01-01T00:00:00.000Z"),
      nominationsCloseAt: new Date("2026-12-31T23:59:59.000Z"),
      votingOpenAt: new Date("2027-02-01T00:00:00.000Z"),
      votingCloseAt: new Date("2027-03-12T23:59:59.000Z"),
    },
    update: {},
  });

  for (const cat of CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      create: {
        slug: cat.slug,
        nameEn: cat.nameEn,
        nameFr: cat.nameFr,
        sortOrder: cat.sortOrder,
        isPeoplesChoice: "isPeoplesChoice" in cat ? Boolean(cat.isPeoplesChoice) : false,
      },
      update: {
        nameEn: cat.nameEn,
        nameFr: cat.nameFr,
        sortOrder: cat.sortOrder,
        isPeoplesChoice: "isPeoplesChoice" in cat ? Boolean(cat.isPeoplesChoice) : false,
      },
    });
  }

  for (const country of AFRICAN_COUNTRIES) {
    await prisma.country.upsert({
      where: { code: country.code },
      create: { name: country.name, code: country.code, live: true },
      update: { name: country.name, live: true },
    });
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL?.toLowerCase().trim();
  if (adminEmail) {
    await prisma.adminUser.upsert({
      where: { email: adminEmail },
      create: { email: adminEmail, role: "admin" },
      update: { role: "admin" },
    });
  }

  console.log(
    `Seeded ${CATEGORIES.length} categories, ${AFRICAN_COUNTRIES.length} countries, settings row.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
