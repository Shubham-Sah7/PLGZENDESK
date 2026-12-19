-- CreateEnum
CREATE TYPE "WorkspacePlan" AS ENUM ('TRIAL', 'TEAM', 'ENTERPRISE');

-- AlterTable
ALTER TABLE "Workspace" ADD COLUMN     "plan" "WorkspacePlan" NOT NULL DEFAULT 'TRIAL',
ADD COLUMN     "planStartedAt" TIMESTAMP(3);
