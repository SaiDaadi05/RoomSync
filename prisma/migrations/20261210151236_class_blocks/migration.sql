-- CreateTable
CREATE TABLE "ClassBlock" (
    "id" TEXT NOT NULL,
    "householdId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "startMin" INTEGER NOT NULL,
    "endMin" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClassBlock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ClassBlock_householdId_idx" ON "ClassBlock"("householdId");

-- AddForeignKey
ALTER TABLE "ClassBlock" ADD CONSTRAINT "ClassBlock_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClassBlock" ADD CONSTRAINT "ClassBlock_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
