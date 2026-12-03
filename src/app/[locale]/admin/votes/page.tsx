import { getTranslations, setRequestLocale } from "next-intl/server";
import { VoidVoteButton } from "@/components/admin/VoidVoteButton";
import { AdminBar } from "@/components/admin/AdminBar";
import { type AdminSession, canVoidVotes, readAdminSession } from "@/lib/admin-auth";
import { redirect } from "@/i18n/navigation";
import { prisma } from "@/lib/db";

export default async function AdminVotesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const sessionMaybe = await readAdminSession();
  const t = await getTranslations("admin");

  if (!sessionMaybe) {
    redirect({ href: "/admin", locale });
    return null;
  }
  const session: AdminSession = sessionMaybe;

  const canVoid = canVoidVotes(session);

  const [totals, recent, ipGroups] = await Promise.all([
    prisma.vote.groupBy({
      by: ["nomineeId"],
      where: { voidedAt: null },
      _count: { _all: true },
    }),
    prisma.vote.findMany({
      where: { voidedAt: null },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        nominee: { select: { fullName: true, slug: true } },
      },
    }),
    prisma.vote.groupBy({
      by: ["voterIpHash"],
      where: { voidedAt: null, voterIpHash: { not: null } },
      _count: { _all: true },
      having: { voterIpHash: { _count: { gte: 5 } } },
    }),
  ]);

  const totalsSorted = [...totals].sort((a, b) => b._count._all - a._count._all);
  const ipGroupsSorted = [...ipGroups]
    .sort((a, b) => b._count._all - a._count._all)
    .slice(0, 20);

  const nomineeIds = totalsSorted.map((x) => x.nomineeId);
  const nominees = await prisma.nominee.findMany({
    where: { id: { in: nomineeIds } },
    select: { id: true, fullName: true, slug: true },
  });
  const nomineeById = new Map(nominees.map((n) => [n.id, n]));

  const voidLabels = {
    voidVote: t("voidVote"),
    voidReason: t("voidReason"),
    save: t("save"),
  };

  return (
    <article className="mx-auto max-w-5xl px-4 py-12">
      <AdminBar email={session.email} role={session.role} />
      <h1 className="mt-0 mb-8 text-3xl">{t("votes")}</h1>

      <section className="mt-10">
        <h2 className="text-2xl">Totals per nominee</h2>
        <table className="mt-4 w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-sand">
              <th className="py-2 pr-4">Nominee</th>
              <th className="py-2">Votes</th>
            </tr>
          </thead>
          <tbody>
            {totalsSorted.map((row) => {
              const n = nomineeById.get(row.nomineeId);
              return (
                <tr key={row.nomineeId} className="border-b border-sand/60">
                  <td className="py-2 pr-4">{n?.fullName ?? row.nomineeId}</td>
                  <td className="py-2">{row._count._all}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl">{t("suspicious")}</h2>
        <p className="text-sm text-earth/75">IP hashes with 5+ votes (non-voided)</p>
        <ul className="mt-3 list-none p-0">
          {ipGroupsSorted.length === 0 ? (
            <li className="text-earth/70">None flagged</li>
          ) : (
            ipGroupsSorted.map((g) => (
              <li key={g.voterIpHash ?? "unknown"} className="py-1 text-sm font-mono">
                {g.voterIpHash?.slice(0, 12)}… — {g._count._all} votes
              </li>
            ))
          )}
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="text-2xl">Recent votes</h2>
        <ul className="mt-4 list-none p-0 flex flex-col gap-4">
          {recent.map((v) => (
            <li
              key={v.id}
              className="flex flex-col gap-2 rounded border border-sand bg-white/70 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="m-0 font-semibold">{v.nominee.fullName}</p>
                <p className="m-0 text-sm text-earth/70">
                  {v.createdAt.toISOString()} · IP hash {v.voterIpHash?.slice(0, 10) ?? "—"}…
                </p>
              </div>
              <VoidVoteButton voteId={v.id} canVoid={canVoid} labels={voidLabels} />
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}