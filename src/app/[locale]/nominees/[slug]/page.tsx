import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ShareButtons } from "@/components/vote/ShareButtons";
import { VoteCountBadge } from "@/components/vote/VoteCountBadge";
import { VotePanel } from "@/components/vote/VotePanel";
import { getPublishedNomineeBySlug, isPubliclyVisible } from "@/lib/nominee-public";
import { getSettings, isVotingOpen } from "@/lib/settings";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const nominee = await getPublishedNomineeBySlug(slug);
  if (!nominee) {
    return { title: "Nominee not found" };
  }

  const description = nominee.whatSheDoes.slice(0, 160);
  const openGraph: Metadata["openGraph"] = {
    title: nominee.fullName,
    description,
    type: "profile",
  };
  if (nominee.photoUrl) {
    openGraph.images = [{ url: nominee.photoUrl, alt: nominee.fullName }];
  }

  return {
    title: nominee.fullName,
    description,
    openGraph,
    twitter: {
      card: nominee.photoUrl ? "summary_large_image" : "summary",
      title: nominee.fullName,
      description,
      images: nominee.photoUrl ? [nominee.photoUrl] : undefined,
    },
  };
}

async function shareUrl(slug: string): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  const proto = h.get("x-forwarded-proto") || "https";
  const base = process.env.NEXT_PUBLIC_APP_URL || (host ? `${proto}://${host}` : "http://localhost:3000");
  return `${base}/nominees/${slug}`;
}

export default async function NomineePage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const nominee = await getPublishedNomineeBySlug(slug);
  if (!nominee || !isPubliclyVisible(nominee)) notFound();

  const settings = await getSettings();
  const votingOpen = isVotingOpen(settings);

  const t = await getTranslations("nominee");
  const tv = await getTranslations("vote");
  const url = await shareUrl(slug);

  const voteLabels = {
    title: tv("title"),
    email: tv("email"),
    sendCode: tv("sendCode"),
    code: tv("code"),
    confirm: tv("confirm"),
    success: tv("success"),
    successBody: tv("successBody"),
    alreadyVoted: tv("alreadyVoted"),
    invalidCode: tv("invalidCode"),
    closed: tv("closed"),
    hibiscusNote: tv("hibiscusNote"),
    genericError: tv("genericError"),
    rateLimited: tv("rateLimited"),
    captcha: tv("captchaRequired"),
  };

  return (
    <article className="mx-auto max-w-4xl px-4 py-12">
      <header className="mb-8 flex flex-col gap-6 sm:flex-row sm:items-start">
        {nominee.photoUrl ? (
          <div className="relative h-48 w-48 shrink-0 overflow-hidden rounded border border-sand">
            <Image
              src={nominee.photoUrl}
              alt={nominee.fullName}
              fill
              className="object-cover"
              sizes="192px"
              priority
            />
          </div>
        ) : null}
        <div className="flex-1">
          <h1 className="mt-0 mb-2 text-3xl sm:text-4xl">{nominee.fullName}</h1>
          <p className="m-0 text-earth/80">
            {[nominee.town, nominee.region, nominee.country.name].filter(Boolean).join(", ")}
          </p>
          <VoteCountBadge nomineeId={nominee.id} />
        </div>
      </header>

      <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-8">
          <section>
            <h2 className="text-2xl">{t("story")}</h2>
            <p className="whitespace-pre-wrap text-lg">{nominee.whyHer}</p>
            {nominee.specificAchievement ? (
              <p className="whitespace-pre-wrap text-lg">{nominee.specificAchievement}</p>
            ) : null}
          </section>

          <section>
            <h2 className="text-2xl">{t("work")}</h2>
            <p className="whitespace-pre-wrap text-lg">{nominee.whatSheDoes}</p>
            {nominee.organization ? (
              <p className="text-lg">
                <strong>{nominee.organization}</strong>
              </p>
            ) : null}
          </section>

          <section>
            <h2 className="text-2xl">{t("impact")}</h2>
            {nominee.whoBenefits ? (
              <p className="whitespace-pre-wrap text-lg">{nominee.whoBenefits}</p>
            ) : null}
            <ul className="text-lg">
              {nominee.beneficiariesApprox ? (
                <li>Beneficiaries: {nominee.beneficiariesApprox}</li>
              ) : null}
              {nominee.yearsActive ? <li>Years active: {nominee.yearsActive}</li> : null}
              {nominee.jobsOrIncomeCreated ? (
                <li>Jobs or income created: {nominee.jobsOrIncomeCreated}</li>
              ) : null}
            </ul>
          </section>

          <section>
            <h2 className="text-2xl">{t("share")}</h2>
            <ShareButtons
              shareUrl={url}
              title={nominee.fullName}
              whatsAppLabel={t("shareWhatsApp")}
              shareLabel={t("share")}
            />
          </section>
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <VotePanel
            nomineeId={nominee.id}
            nomineeName={nominee.fullName}
            votingOpen={votingOpen}
            labels={voteLabels}
          />
        </aside>
      </div>
    </article>
  );
}