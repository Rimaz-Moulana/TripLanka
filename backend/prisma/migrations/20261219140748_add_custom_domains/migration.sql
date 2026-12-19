-- CreateEnum
CREATE TYPE "CustomDomainStatus" AS ENUM ('PENDING_DNS', 'DNS_VERIFIED', 'ACTIVE', 'DISABLED');

-- CreateTable
CREATE TABLE "custom_domains" (
    "id" UUID NOT NULL,
    "domain" TEXT NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "status" "CustomDomainStatus" NOT NULL DEFAULT 'PENDING_DNS',
    "verification_token" TEXT NOT NULL,
    "txt_record_name" TEXT NOT NULL,
    "expected_target" TEXT NOT NULL,
    "dns_verified" BOOLEAN NOT NULL DEFAULT false,
    "txt_record_valid" BOOLEAN NOT NULL DEFAULT false,
    "routing_record_valid" BOOLEAN NOT NULL DEFAULT false,
    "force_activated" BOOLEAN NOT NULL DEFAULT false,
    "last_checked_at" TIMESTAMP(3),
    "last_diagnostics" JSONB NOT NULL DEFAULT '{}',
    "activated_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "custom_domains_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "custom_domains_domain_key" ON "custom_domains"("domain");

-- CreateIndex
CREATE INDEX "custom_domains_status_is_primary_idx" ON "custom_domains"("status", "is_primary");
