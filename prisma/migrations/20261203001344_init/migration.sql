-- CreateEnum
CREATE TYPE "AppPhase" AS ENUM ('coming_soon', 'nominations_open', 'verification', 'profiles_published', 'voting_open', 'results');

-- CreateEnum
CREATE TYPE "ShowVoteCounts" AS ENUM ('hidden', 'tiers', 'live');

-- CreateEnum
CREATE TYPE "NominationStatus" AS ENUM ('new', 'shortlisted', 'consent_pending', 'verified', 'rejected');

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('admin', 'coordinator');

-- CreateEnum
CREATE TYPE "NominatorRelationship" AS ENUM ('family', 'friend', 'customer', 'colleague', 'community_member', 'self');

-- CreateTable
CREATE TABLE "settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "phase" "AppPhase" NOT NULL DEFAULT 'coming_soon',
    "show_vote_counts" "ShowVoteCounts" NOT NULL DEFAULT 'hidden',
    "phase_opens_at" TIMESTAMP(3),
    "phase_closes_at" TIMESTAMP(3),
    "nominations_open_at" TIMESTAMP(3),
    "nominations_close_at" TIMESTAMP(3),
    "voting_open_at" TIMESTAMP(3),
    "voting_close_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "name_fr" TEXT,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_peoples_choice" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "countries" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" CHAR(2) NOT NULL,
    "live" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "countries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nominations" (
    "id" TEXT NOT NULL,
    "status" "NominationStatus" NOT NULL DEFAULT 'new',
    "full_name" TEXT NOT NULL,
    "country_id" TEXT NOT NULL,
    "region" TEXT,
    "town" TEXT NOT NULL DEFAULT '',
    "phone" TEXT,
    "email" TEXT,
    "languages" TEXT,
    "photo_url" TEXT,
    "organization" TEXT,
    "what_she_does" TEXT NOT NULL,
    "who_benefits" TEXT,
    "beneficiaries_approx" TEXT,
    "years_active" TEXT,
    "jobs_or_income_created" TEXT,
    "why_her" TEXT NOT NULL,
    "specific_achievement" TEXT,
    "media_links" TEXT,
    "social_or_website" TEXT,
    "voucher_name" TEXT,
    "voucher_contact" TEXT,
    "nominator_name" TEXT NOT NULL,
    "nominator_contact" TEXT NOT NULL,
    "relationship" "NominatorRelationship" NOT NULL,
    "how_heard" TEXT,
    "ambassador_code" TEXT,
    "admin_notes" TEXT,
    "consent_token" TEXT,
    "consent_at" TIMESTAMP(3),
    "submitter_ip_hash" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nominations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nomination_categories" (
    "nomination_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,

    CONSTRAINT "nomination_categories_pkey" PRIMARY KEY ("nomination_id","category_id")
);

-- CreateTable
CREATE TABLE "nominees" (
    "id" TEXT NOT NULL,
    "nomination_id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "country_id" TEXT NOT NULL,
    "region" TEXT,
    "town" TEXT,
    "organization" TEXT,
    "what_she_does" TEXT NOT NULL,
    "who_benefits" TEXT,
    "beneficiaries_approx" TEXT,
    "years_active" TEXT,
    "jobs_or_income_created" TEXT,
    "why_her" TEXT NOT NULL,
    "specific_achievement" TEXT,
    "media_links" TEXT,
    "social_or_website" TEXT,
    "languages" TEXT,
    "photo_url" TEXT,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "consent_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "nominees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "nominee_categories" (
    "nominee_id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,

    CONSTRAINT "nominee_categories_pkey" PRIMARY KEY ("nominee_id","category_id")
);

-- CreateTable
CREATE TABLE "votes" (
    "id" TEXT NOT NULL,
    "nominee_id" TEXT NOT NULL,
    "voter_email_hash" TEXT NOT NULL,
    "voter_ip_hash" TEXT,
    "verified_at" TIMESTAMP(3) NOT NULL,
    "voided_at" TIMESTAMP(3),
    "void_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "votes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vote_verifications" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "email_hash" TEXT NOT NULL,
    "nominee_id" TEXT NOT NULL,
    "code_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "ip_hash" TEXT,
    "consumed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vote_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_users" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'admin',
    "country_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_magic_links" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_magic_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rate_limit_buckets" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "window_start" TIMESTAMP(3) NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "rate_limit_buckets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "countries_code_key" ON "countries"("code");

-- CreateIndex
CREATE UNIQUE INDEX "nominations_consent_token_key" ON "nominations"("consent_token");

-- CreateIndex
CREATE INDEX "nominations_status_idx" ON "nominations"("status");

-- CreateIndex
CREATE INDEX "nominations_country_id_idx" ON "nominations"("country_id");

-- CreateIndex
CREATE INDEX "nominations_submitter_ip_hash_created_at_idx" ON "nominations"("submitter_ip_hash", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "nominees_nomination_id_key" ON "nominees"("nomination_id");

-- CreateIndex
CREATE UNIQUE INDEX "nominees_slug_key" ON "nominees"("slug");

-- CreateIndex
CREATE INDEX "nominees_country_id_published_idx" ON "nominees"("country_id", "published");

-- CreateIndex
CREATE INDEX "nominees_published_idx" ON "nominees"("published");

-- CreateIndex
CREATE UNIQUE INDEX "votes_voter_email_hash_key" ON "votes"("voter_email_hash");

-- CreateIndex
CREATE INDEX "votes_nominee_id_idx" ON "votes"("nominee_id");

-- CreateIndex
CREATE INDEX "votes_voter_ip_hash_created_at_idx" ON "votes"("voter_ip_hash", "created_at");

-- CreateIndex
CREATE INDEX "vote_verifications_email_hash_nominee_id_idx" ON "vote_verifications"("email_hash", "nominee_id");

-- CreateIndex
CREATE INDEX "vote_verifications_expires_at_idx" ON "vote_verifications"("expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "admin_magic_links_token_hash_key" ON "admin_magic_links"("token_hash");

-- CreateIndex
CREATE INDEX "admin_magic_links_email_idx" ON "admin_magic_links"("email");

-- CreateIndex
CREATE INDEX "rate_limit_buckets_key_idx" ON "rate_limit_buckets"("key");

-- CreateIndex
CREATE UNIQUE INDEX "rate_limit_buckets_key_window_start_key" ON "rate_limit_buckets"("key", "window_start");

-- AddForeignKey
ALTER TABLE "nominations" ADD CONSTRAINT "nominations_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nomination_categories" ADD CONSTRAINT "nomination_categories_nomination_id_fkey" FOREIGN KEY ("nomination_id") REFERENCES "nominations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nomination_categories" ADD CONSTRAINT "nomination_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nominees" ADD CONSTRAINT "nominees_nomination_id_fkey" FOREIGN KEY ("nomination_id") REFERENCES "nominations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nominees" ADD CONSTRAINT "nominees_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nominee_categories" ADD CONSTRAINT "nominee_categories_nominee_id_fkey" FOREIGN KEY ("nominee_id") REFERENCES "nominees"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "nominee_categories" ADD CONSTRAINT "nominee_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "votes" ADD CONSTRAINT "votes_nominee_id_fkey" FOREIGN KEY ("nominee_id") REFERENCES "nominees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_users" ADD CONSTRAINT "admin_users_country_id_fkey" FOREIGN KEY ("country_id") REFERENCES "countries"("id") ON DELETE SET NULL ON UPDATE CASCADE;
