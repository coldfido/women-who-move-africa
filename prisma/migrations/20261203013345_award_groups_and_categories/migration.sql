-- CreateEnum
CREATE TYPE "AwardGroup" AS ENUM ('main', 'special');

-- AlterTable
ALTER TABLE "categories" ADD COLUMN     "award_group" "AwardGroup" NOT NULL DEFAULT 'main';

-- CreateIndex
CREATE INDEX "categories_award_group_sort_order_idx" ON "categories"("award_group", "sort_order");
