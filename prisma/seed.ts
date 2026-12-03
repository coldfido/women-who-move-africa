import { PrismaClient, AppPhase, AwardGroup, ShowVoteCounts } from "@prisma/client";
import { AFRICAN_COUNTRY_CODES, CATEGORY_SLUGS } from "./seed-data";

const prisma = new PrismaClient();

const CATEGORY_META: Record<
  (typeof CATEGORY_SLUGS)[number],
  {
    nameEn: string;
    nameFr: string;
    awardGroup: AwardGroup;
    isPeoplesChoice?: boolean;
  }
> = {
  "entrepreneurship-economic-empowerment": {
    nameEn: "Women in Entrepreneurship & Economic Empowerment",
    nameFr: "Femmes dans l'entrepreneuriat et l'autonomisation économique",
    awardGroup: AwardGroup.main,
  },
  "community-development-social-impact": {
    nameEn: "Women in Community Development & Social Impact",
    nameFr: "Femmes dans le développement communautaire et l'impact social",
    awardGroup: AwardGroup.main,
  },
  "education-mentorship-youth": {
    nameEn: "Women in Education, Mentorship & Youth Development",
    nameFr: "Femmes dans l'éducation, le mentorat et le développement des jeunes",
    awardGroup: AwardGroup.main,
  },
  "health-wellness-humanitarian": {
    nameEn: "Women in Health, Wellness & Humanitarian Services",
    nameFr: "Femmes dans la santé, le bien-être et l'action humanitaire",
    awardGroup: AwardGroup.main,
  },
  "agriculture-environment-rural": {
    nameEn: "Women in Agriculture, Environment & Rural Development",
    nameFr: "Femmes dans l'agriculture, l'environnement et le développement rural",
    awardGroup: AwardGroup.main,
  },
  "leadership-advocacy-social-justice": {
    nameEn: "Women in Leadership, Advocacy & Social Justice",
    nameFr: "Femmes dans le leadership, le plaidoyer et la justice sociale",
    awardGroup: AwardGroup.main,
  },
  "innovation-arts-culture-technology": {
    nameEn: "Women in Innovation, Arts, Culture & Technology",
    nameFr: "Femmes dans l'innovation, les arts, la culture et la technologie",
    awardGroup: AwardGroup.main,
  },
  "unsung-heroine": {
    nameEn: "Unsung Heroine of the Year",
    nameFr: "Héroïne méconnue de l'année",
    awardGroup: AwardGroup.special,
  },
  "young-woman-of-impact": {
    nameEn: "Young Woman of Impact",
    nameFr: "Jeune femme d'impact",
    awardGroup: AwardGroup.special,
  },
  "peoples-choice": {
    nameEn: "People's Choice Woman of the Year",
    nameFr: "Femme de l'année — choix du public",
    awardGroup: AwardGroup.special,
    isPeoplesChoice: true,
  },
  "lifetime-achievement": {
    nameEn: "Lifetime Achievement Award",
    nameFr: "Prix pour l'ensemble de la carrière",
    awardGroup: AwardGroup.special,
  },
  "african-grassroots-woman": {
    nameEn: "African Grassroots Woman of the Year",
    nameFr: "Femme de terrain africaine de l'année",
    awardGroup: AwardGroup.special,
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
        awardGroup: cat.awardGroup,
        isPeoplesChoice: Boolean(cat.isPeoplesChoice),
      },
      update: {
        nameEn: cat.nameEn,
        nameFr: cat.nameFr,
        sortOrder: cat.sortOrder,
        awardGroup: cat.awardGroup,
        isPeoplesChoice: Boolean(cat.isPeoplesChoice),
      },
    });
  }

  // Drop placeholder categories from earlier seeds (join rows cascade).
  await prisma.category.deleteMany({
    where: { slug: { notIn: [...CATEGORY_SLUGS] } },
  });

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
