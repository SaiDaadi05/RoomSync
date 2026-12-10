-- AlterTable
ALTER TABLE "Household" ADD COLUMN     "depositCents" INTEGER,
ADD COLUMN     "depositDeductionCents" INTEGER,
ADD COLUMN     "leaseEnd" TEXT,
ADD COLUMN     "leaseStart" TEXT,
ADD COLUMN     "moveOutChecklistAt" TIMESTAMP(3);
