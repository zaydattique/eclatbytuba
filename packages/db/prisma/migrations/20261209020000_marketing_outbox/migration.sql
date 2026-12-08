ALTER TABLE "orders" ADD COLUMN "attribution" JSONB;
CREATE TABLE "marketing_jobs" ("id" TEXT NOT NULL,"orderId" TEXT NOT NULL,"eventName" TEXT NOT NULL,"datasetId" TEXT NOT NULL,"userAgent" TEXT NOT NULL,"status" TEXT NOT NULL DEFAULT 'PENDING',"attempts" INTEGER NOT NULL DEFAULT 0,"nextAttempt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,"lockedUntil" TIMESTAMP(3),"sentAt" TIMESTAMP(3),"lastError" TEXT,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "marketing_jobs_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "marketing_jobs_orderId_eventName_key" ON "marketing_jobs"("orderId","eventName");
CREATE INDEX "marketing_jobs_status_nextAttempt_idx" ON "marketing_jobs"("status","nextAttempt");
ALTER TABLE "marketing_jobs" ADD CONSTRAINT "marketing_jobs_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
