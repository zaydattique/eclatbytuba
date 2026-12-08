CREATE TABLE "admin_audit" ("id" TEXT NOT NULL,"actor" TEXT NOT NULL,"action" TEXT NOT NULL,"target" TEXT NOT NULL,"detail" JSONB,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "admin_audit_pkey" PRIMARY KEY ("id"));
CREATE INDEX "admin_audit_createdAt_idx" ON "admin_audit"("createdAt");
CREATE INDEX "admin_audit_target_createdAt_idx" ON "admin_audit"("target","createdAt");
