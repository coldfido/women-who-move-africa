import { prisma } from "@/lib/db";

/** Mirrors public visibility rules for nominee profiles. */
export function isPubliclyVisible(nominee: {
  published: boolean;
  consentAt: Date | null;
}) {
  return Boolean(nominee.published && nominee.consentAt);
}

export function publishedNomineeWhere() {
  return { published: true };
}

export async function getPublishedNomineeBySlug(slug: string) {
  const nominee = await prisma.nominee.findFirst({
    where: { slug, ...publishedNomineeWhere() },
    include: {
      country: true,
      categories: { include: { category: true } },
    },
  });
  if (!nominee || !isPubliclyVisible(nominee)) return null;
  return nominee;
}

export async function getLiveCountriesWithNomineeCounts() {
  const [countries, nomineeCounts] = await Promise.all([
    prisma.country.findMany({
      where: { live: true },
      orderBy: { name: "asc" },
    }),
    prisma.nominee.groupBy({
      by: ["countryId"],
      where: publishedNomineeWhere(),
      _count: { _all: true },
    }),
  ]);

  const countByCountry = new Map(
    nomineeCounts.map((row) => [row.countryId, row._count._all]),
  );

  return countries.map((country) => ({
    ...country,
    publishedNomineeCount: countByCountry.get(country.id) ?? 0,
  }));
}

export async function getPublishedNomineesForCountryCode(code: string) {
  const normalized = code.trim().toUpperCase();
  const country = await prisma.country.findFirst({
    where: { code: normalized, live: true },
  });
  if (!country) return null;

  const nominees = (
    await prisma.nominee.findMany({
      where: { countryId: country.id, ...publishedNomineeWhere() },
      orderBy: { fullName: "asc" },
      include: { country: true },
    })
  ).filter(isPubliclyVisible);

  return { country, nominees };
}