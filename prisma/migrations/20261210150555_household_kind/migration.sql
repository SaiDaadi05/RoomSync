-- CreateEnum
CREATE TYPE "HouseholdKind" AS ENUM ('APARTMENT', 'DORM');

-- AlterTable
ALTER TABLE "Household" ADD COLUMN     "kind" "HouseholdKind" NOT NULL DEFAULT 'APARTMENT',
ADD COLUMN     "moneyEnabled" BOOLEAN NOT NULL DEFAULT true;
