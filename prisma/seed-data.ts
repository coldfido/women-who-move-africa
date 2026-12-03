/** Shared seed constants for runtime seed + constraint tests (no DB). */

/**
 * Official WWMA awards:
 * 7 main + 5 special recognition (People's Choice is vote-only).
 */
export const CATEGORY_SLUGS = [
  // Main
  "entrepreneurship-economic-empowerment",
  "community-development-social-impact",
  "education-mentorship-youth",
  "health-wellness-humanitarian",
  "agriculture-environment-rural",
  "leadership-advocacy-social-justice",
  "innovation-arts-culture-technology",
  // Special recognition
  "unsung-heroine",
  "young-woman-of-impact",
  "peoples-choice",
  "lifetime-achievement",
  "african-grassroots-woman",
] as const;

export const MAIN_CATEGORY_COUNT = 7;
export const SPECIAL_CATEGORY_COUNT = 5;

export const AFRICAN_COUNTRY_CODES = [
  "DZ",
  "AO",
  "BJ",
  "BW",
  "BF",
  "BI",
  "CV",
  "CM",
  "CF",
  "TD",
  "KM",
  "CG",
  "CI",
  "CD",
  "DJ",
  "EG",
  "GQ",
  "ER",
  "SZ",
  "ET",
  "GA",
  "GM",
  "GH",
  "GN",
  "GW",
  "KE",
  "LS",
  "LR",
  "LY",
  "MG",
  "MW",
  "ML",
  "MR",
  "MU",
  "MA",
  "MZ",
  "NA",
  "NE",
  "NG",
  "RW",
  "ST",
  "SN",
  "SC",
  "SL",
  "SO",
  "ZA",
  "SS",
  "SD",
  "TZ",
  "TG",
  "TN",
  "UG",
  "ZM",
  "ZW",
] as const;
